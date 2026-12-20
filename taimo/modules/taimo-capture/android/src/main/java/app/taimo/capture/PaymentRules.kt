package app.taimo.capture

import android.content.Context
import org.json.JSONArray
import org.json.JSONObject

/**
 * Las mismas reglas que usa la app en src/domain/notifications.ts, leídas de
 * assets/taimo_payment_rules.json: bancos y carteras conocidos, palabras de
 * pago en ~25 idiomas y todas las monedas del mundo. Aquí solo se decide si un
 * aviso es un pago (para guardarlo y avisar); la app lo interpreta al abrirse.
 */
class PaymentRules private constructor(json: JSONObject) {
  private val apps: Set<String> = json.getJSONObject("apps").keys().asSequence().toSet()
  private val wallets: Set<String> = json.getJSONArray("wallets").strings().toSet()
  private val deny: Set<String> = json.getJSONArray("deny").strings().toSet()
  private val purchase = Regex(json.getString("purchase"), RegexOption.IGNORE_CASE)
  private val notPurchase = Regex(json.getString("notPurchase"), RegexOption.IGNORE_CASE)
  /** «tarjeta», «card»…: sueltas no prueban un pago (un anuncio dice «pide tu tarjeta»). */
  private val cardWords = Regex(json.getString("cardWords"), RegexOption.IGNORE_CASE)
  /** «Starbucks\n-4,50 €»: un importe en negativo es dinero que sale. */
  private val negativeAmount = Regex("(?:^|[\\s(])[-−](?:\\p{Sc}\\s?)?\\d", RegexOption.MULTILINE)
  private val cardHint = Regex(json.getString("cardHint"), RegexOption.IGNORE_CASE)
  /** Lo que solo pone un banco (últimos números de la tarjeta, Apple/Google Pay): un SMS de un amigo no lo lleva. */
  private val cardDigits = Regex(json.getString("cardDigits"), RegexOption.IGNORE_CASE)
  /** Apps que por su nombre son de un banco o cartera aunque no estén en la lista. */
  private val bankApp = Regex(json.getString("bankApp"), RegexOption.IGNORE_CASE)
  /** «12,40 € en MERCADONA», «MERCADONA · 12,40 €»: en apps de banco, un comercio con importe ya es un pago. */
  private val merchantHint = Regex(json.getString("merchantHint"), RegexOption.MULTILINE)
  /** «Has recibido un Bizum de 25 € de LAURA»: dinero que te mandan (para saldar deudas de grupo). */
  private val incoming: Regex? = json.optString("incoming", "").takeIf { it.isNotEmpty() }?.let { Regex(it, RegexOption.IGNORE_CASE) }
  // Devoluciones de tiendas («Devolución de 29,99 € en ZARA»): viajan como dinero recibido.
  private val refund: Regex? = json.optString("refund", "").takeIf { it.isNotEmpty() }?.let { Regex(it, RegexOption.IGNORE_CASE) }
  private val refundNot: Regex? = json.optString("refundNot", "").takeIf { it.isNotEmpty() }?.let { Regex(it, RegexOption.IGNORE_CASE) }
  /** «Retirada de efectivo de 50 € en cajero»: dinero que pasa al monedero (no es un gasto). */
  private val atm: Regex? = json.optString("atm", "").takeIf { it.isNotEmpty() }?.let { Regex(it, RegexOption.IGNORE_CASE) }
  private val salary: Regex? = json.optString("salary", "").takeIf { it.isNotEmpty() }?.let { Regex(it, RegexOption.IGNORE_CASE) }
  private val salaryNot: Regex? = json.optString("salaryNot", "").takeIf { it.isNotEmpty() }?.let { Regex(it, RegexOption.IGNORE_CASE) }
  /** «Has recargado 50 € en tu tarjeta», «Compra en REVOLUT»: dinero que pasas a otra cuenta tuya. */
  private val topUp: Regex? = json.optString("topUp", "").takeIf { it.isNotEmpty() }?.let { Regex(it, RegexOption.IGNORE_CASE) }
  private val atmNot: Regex? = json.optString("atmNot", "").takeIf { it.isNotEmpty() }?.let { Regex(it, RegexOption.IGNORE_CASE) }
  private val balanceBefore = Regex("(${json.getString("balance")})[^\\d]{0,25}$", RegexOption.IGNORE_CASE)
  private val money: List<Regex>

  init {
    val symbols = json.getJSONArray("symbols")
    val tokens = (0 until symbols.length()).map { symbols.getJSONArray(it).getString(0) } +
      json.getJSONArray("codes").strings() +
      listOf("euros", "euro", "eur", "dólares", "dollars", "kronor", "kroner")
    val token = tokens.sortedByDescending { it.length }.joinToString("|") { Regex.escape(it) }
    val num = "(?:\\d{1,2}(?:,\\d{2})+,\\d{3}|\\d{1,3}(?:[ \\u00a0\\u202f.,'’]\\d{3})+|\\d+)(?:[.,]\\d{1,2})?(?:[.,]-)?"
    money = listOf(Regex("(?:$token)\\s?-?\\s?$num"), Regex("-?$num\\s?(?:$token)"))
  }

  /** Mensajería, redes, correo y apps ignoradas: sus avisos no se leen nunca. */
  fun isPrivate(pkg: String, ignored: Set<String>): Boolean = pkg in deny || pkg in ignored

  /** El importe tal cual aparece ("¥3,000", "12,40 €") si el aviso es un pago; si no, null. */
  fun match(pkg: String, ignored: Set<String>, title: String, text: String): String? {
    if (pkg in deny || pkg in ignored) return null
    val full = "$title\n$text"
    if (notPurchase.containsMatchIn(full)) return null
    val amount = findAmount(full) ?: return null
    val isPayment = if (pkg in apps || bankApp.containsMatchIn(pkg)) {
      pkg in wallets || purchase.containsMatchIn(cardWords.replace(full, " ")) ||
        merchantHint.containsMatchIn(full) || negativeAmount.containsMatchIn(full)
    } else {
      // Cualquier otra app (también los SMS del banco): palabra de pago, tarjeta y algo que solo pone un banco.
      purchase.containsMatchIn(full) && cardHint.containsMatchIn(full) &&
        (cardDigits.containsMatchIn(full) || merchantHint.containsMatchIn(full))
    }
    return if (isPayment) amount else null
  }

  /** Importe de un Bizum que te han mandado, solo en apps de banco conocidas; si no, null. */
  fun incomingBizum(pkg: String, ignored: Set<String>, title: String, text: String): String? {
    val re = incoming ?: return null
    if (pkg in deny || pkg in ignored) return null
    if (pkg !in apps && !bankApp.containsMatchIn(pkg)) return null
    val full = "$title\n$text"
    val isRefund = refund?.containsMatchIn(full) == true && refundNot?.containsMatchIn(full) != true
    if (!isRefund && !re.containsMatchIn(full)) return null
    return findAmount(full)
  }

  /** Importe de la nómina que te ha llegado, solo en apps de banco conocidas; si no, null. */
  fun salaryIn(pkg: String, ignored: Set<String>, title: String, text: String): String? {
    val re = salary ?: return null
    if (pkg in deny || pkg in ignored) return null
    if (pkg !in apps && !bankApp.containsMatchIn(pkg)) return null
    val full = "$title\n$text"
    if (!re.containsMatchIn(full) || salaryNot?.containsMatchIn(full) == true) return null
    return findAmount(full)
  }

  /** Importe sacado del cajero, solo en apps de banco conocidas; si no, null. */
  fun cashWithdrawal(pkg: String, ignored: Set<String>, title: String, text: String): String? {
    val re = atm ?: return null
    if (pkg in deny || pkg in ignored) return null
    if (pkg !in apps && !bankApp.containsMatchIn(pkg)) return null
    val full = "$title\n$text"
    if (!re.containsMatchIn(full) || atmNot?.containsMatchIn(full) == true) return null
    return findAmount(full)
  }

  /** Importe pasado a otra cuenta o tarjeta tuya, solo en apps de banco conocidas; si no, null. */
  fun topUpOut(pkg: String, ignored: Set<String>, title: String, text: String): String? {
    val re = topUp ?: return null
    if (pkg in deny || pkg in ignored) return null
    if (pkg !in apps && !bankApp.containsMatchIn(pkg)) return null
    val full = "$title\n$text"
    if (!re.containsMatchIn(full)) return null
    return findAmount(full)
  }

  /**
   * Para la pantalla «¿Funciona?»: un aviso con importe que no se ha apuntado
   * (de una app que no está en la lista negra). Sirve para ver qué banco falla.
   */
  fun looksLikeMoney(pkg: String, ignored: Set<String>, title: String, text: String): Boolean =
    pkg !in deny && pkg !in ignored && findAmount("$title\n$text") != null

  private fun findAmount(full: String): String? {
    val candidates = money.flatMap { it.findAll(full).toList() }.sortedBy { it.range.first }
    for (m in candidates) {
      val start = m.range.first
      val end = m.range.last + 1
      if (start > 0 && (full[start - 1].isDigit() || (m.value.first().isLetter() && full[start - 1].isLetter()))) continue
      if (end < full.length && m.value.last().isLetter() && full[end].isLetter()) continue
      if (start > 0 && full[start - 1] in "*xX•·") continue
      if (balanceBefore.containsMatchIn(full.substring(maxOf(0, start - 40), start))) continue
      return m.value.trim()
    }
    return null
  }

  companion object {
    @Volatile private var instance: PaymentRules? = null

    fun get(context: Context): PaymentRules =
      instance ?: synchronized(this) {
        instance ?: PaymentRules(
          JSONObject(context.assets.open("taimo_payment_rules.json").bufferedReader().use { it.readText() }),
        ).also { instance = it }
      }

    private fun JSONArray.strings(): List<String> = (0 until length()).map { getString(it) }
  }
}
