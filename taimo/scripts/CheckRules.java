import java.nio.file.*;
import java.util.regex.*;

/**
 * Comprueba que cada regla de texto de taimo_payment_rules.json se puede usar en Android.
 * Kotlin (PaymentRules.kt) usa las expresiones de Java, que no siempre aceptan lo mismo
 * que JavaScript: una regla que solo funcione en JS haría que el lector de avisos falle.
 * Uso: java scripts/CheckRules.java modules/taimo-capture/android/src/main/assets/taimo_payment_rules.json
 */
public class CheckRules {
  public static void main(String[] args) throws Exception {
    String json = Files.readString(Path.of(args[0]));
    Matcher m = Pattern.compile("\"(\\w+)\": \"").matcher(json);
    int count = 0;
    boolean ok = true;
    while (m.find()) {
      String key = m.group(1);
      int i = m.end();
      StringBuilder b = new StringBuilder();
      for (; json.charAt(i) != '"'; i++) {
        char c = json.charAt(i);
        if (c == '\\') {
          char n = json.charAt(++i);
          if (n == 'n') b.append('\n');
          else if (n == 't') b.append('\t');
          else if (n == 'u') { b.append((char) Integer.parseInt(json.substring(i + 1, i + 5), 16)); i += 4; }
          else b.append(n);
        } else b.append(c);
      }
      if (key.equals("version")) continue;
      try {
        Pattern.compile(b.toString(), Pattern.CASE_INSENSITIVE | Pattern.UNICODE_CASE | Pattern.MULTILINE);
        count++;
      } catch (PatternSyntaxException e) {
        ok = false;
        System.out.println("::error::La regla \"" + key + "\" no funciona en Android: " + e.getDescription());
      }
    }
    System.out.println(count + " reglas comprobadas");
    if (!ok || count < 10) System.exit(1);
  }
}
