// Конструктор СИГНАЛЫ (КН-06): центр сети приложения (Java, signaly-app) → JavaScript, чтобы проба шла с тем же центром, что на игре.
// Разбирает и типизирует сам javac (com.sun.source), поэтому «/», «+», remove(int) и строки переводятся по типам, а не на глаз.
// Чего переводчик не знает — ошибка, а не догадка. Библиотека Java (Map, List, String…) — runtime.js рядом. Запуск — build.mjs.
// java --add-exports jdk.compiler/com.sun.tools.javac.{tree,code,api}=ALL-UNNAMED Java2Js.java <какие классы> <какие методы пустыми> <все .java…>
import com.sun.source.tree.*;
import com.sun.source.util.*;
import com.sun.tools.javac.code.*;
import com.sun.tools.javac.tree.JCTree;
import com.sun.tools.javac.tree.JCTree.*;
import com.sun.tools.javac.tree.TreeInfo;
import java.io.File;
import java.util.*;
import java.util.stream.*;
import javax.lang.model.element.ElementKind;
import javax.tools.*;

public class Java2Js {
  static final Set<String> RESERVED = new HashSet<>(Arrays.asList("in", "var", "let", "function", "delete", "typeof", "of", "arguments", "eval", "with", "yield", "await", "export", "J"));
  static Set<String> emit, empty;
  static final Set<String> used = new TreeSet<>();
  static final StringBuilder statics = new StringBuilder();
  static Types types;

  public static void main(String[] a) throws Exception {
    emit = new HashSet<>(Arrays.asList(a[0].split(",")));
    empty = new HashSet<>(Arrays.asList(a[1].split(",")));
    JavaCompiler c = ToolProvider.getSystemJavaCompiler();
    StandardJavaFileManager fm = c.getStandardFileManager(null, null, null);
    List<File> files = Arrays.stream(a).skip(2).map(File::new).collect(Collectors.toList());
    JavacTask task = (JavacTask) c.getTask(null, fm, null, Arrays.asList("-Xlint:none", "-proc:none"), null, fm.getJavaFileObjectsFromFiles(files));
    List<CompilationUnitTree> units = new ArrayList<>();
    for (CompilationUnitTree u : task.parse()) units.add(u);
    task.analyze();
    types = Types.instance(((com.sun.tools.javac.api.BasicJavacTask) task).getContext());
    StringBuilder out = new StringBuilder();
    for (CompilationUnitTree u : units) for (Tree t : u.getTypeDecls())
      if (t instanceof JCClassDecl && emit.contains(((JCClassDecl) t).name.toString())) out.append(cls((JCClassDecl) t));
    System.out.println(out.append(statics));
    System.out.println("/* lib: " + String.join(" ", used) + " */");
  }

  static RuntimeException no(JCTree t, String why) { return new RuntimeException("перевод: " + why + " — " + t.getClass().getSimpleName() + ": " + t.toString().replaceAll("\\s+", " ")); }
  static String jsClass(Symbol s) { return s.owner != null && s.owner.kind == Kinds.Kind.TYP ? jsClass(s.owner) + "_" + s.name : s.name.toString(); }
  static String id(String n) { return RESERVED.contains(n) ? n + "_" : n; }
  static boolean ours(Symbol s) { return s != null && s.outermostClass() != null && s.outermostClass().packge().toString().startsWith("ru.signaly"); }

  /** Имя метода: «имя$», а если таких в классе несколько — «имя$3» по числу значений. */
  static String mn(Symbol.MethodSymbol s) {
    int same = 0;
    for (Symbol x : s.owner.members().getSymbolsByName(s.name)) if (x instanceof Symbol.MethodSymbol) same++;
    return s.name + "$" + (same > 1 ? s.params().size() : "");
  }

  /* ---------- классы ---------- */
  static String cls(JCClassDecl d) {
    if ((d.mods.flags & Flags.INTERFACE) != 0) return "";
    String n = jsClass(d.sym);
    StringBuilder b = new StringBuilder("class " + n + " {\n"), init = new StringBuilder(), inner = new StringBuilder();
    Set<String> seen = new HashSet<>();
    JCMethodDecl ctor = null;
    for (JCTree m : d.defs) {
      if (m instanceof JCVariableDecl) {
        JCVariableDecl v = (JCVariableDecl) m;
        String val = v.init == null ? zero(v.sym.type) : ex(v.init);
        if (v.sym.isStatic()) statics.append(n + "." + v.name + " = " + val + ";\n");
        else init.append("this." + v.name + " = " + val + ";\n");
      } else if (m instanceof JCClassDecl) inner.append(cls((JCClassDecl) m));
      else if (m instanceof JCMethodDecl) {
        JCMethodDecl x = (JCMethodDecl) m;
        if (x.name.toString().equals("<init>")) { if (ctor != null) throw no(x, "два конструктора"); ctor = x; continue; }
        if (!seen.add(mn(x.sym))) throw no(x, "два метода с одним именем и числом значений");
        String ps = x.params.stream().map(p -> ((p.mods.flags & Flags.VARARGS) != 0 ? "..." : "") + id(p.name.toString())).collect(Collectors.joining(", "));
        b.append((x.sym.isStatic() ? "static " : "") + mn(x.sym) + "(" + ps + ") " + (empty.contains(n + "." + x.name) ? "{ }" : st(x.body)) + "\n");
      } else throw no(m, "член класса");
    }
    String ps = ctor == null ? "" : ctor.params.stream().map(p -> id(p.name.toString())).collect(Collectors.joining(", "));
    StringBuilder body = new StringBuilder();
    if (ctor != null) for (JCStatement s : ctor.body.stats) if (!s.toString().startsWith("super(")) body.append(st(s)).append("\n");
    return b + "constructor(" + ps + ") {\n" + init + body + "}\n}\n" + inner;
  }
  static String zero(Type t) { return t.isPrimitive() ? t.getTag() == TypeTag.BOOLEAN ? "false" : "0" : "null"; }

  /* ---------- операторы ---------- */
  static String st(JCTree t) {
    if (t == null) return ";";
    if (t instanceof JCBlock) return "{\n" + ((JCBlock) t).stats.stream().map(Java2Js::st).collect(Collectors.joining("\n")) + "\n}";
    if (t instanceof JCVariableDecl) { JCVariableDecl v = (JCVariableDecl) t; return "let " + id(v.name.toString()) + (v.init == null ? "" : " = " + ex(v.init)) + ";"; }
    if (t instanceof JCExpressionStatement) return ex(((JCExpressionStatement) t).expr) + ";";
    if (t instanceof JCIf) { JCIf i = (JCIf) t; return "if (" + bare(i.cond) + ") " + st(i.thenpart) + (i.elsepart == null ? "" : "\nelse " + st(i.elsepart)); }
    if (t instanceof JCReturn) return "return" + (((JCReturn) t).expr == null ? "" : " " + ex(((JCReturn) t).expr)) + ";";
    if (t instanceof JCEnhancedForLoop) { JCEnhancedForLoop f = (JCEnhancedForLoop) t; return "for (const " + id(f.var.name.toString()) + " of J.each(" + ex(f.expr) + ")) " + st(f.body); }
    if (t instanceof JCForLoop) {
      JCForLoop f = (JCForLoop) t;
      String in = "";
      for (JCStatement s : f.init) {
        if (s instanceof JCVariableDecl) { JCVariableDecl v = (JCVariableDecl) s; in += (in.isEmpty() ? "let " : ", ") + id(v.name.toString()) + " = " + ex(v.init); }
        else in += (in.isEmpty() ? "" : ", ") + ex(((JCExpressionStatement) s).expr);
      }
      return "for (" + in + "; " + (f.cond == null ? "" : ex(f.cond)) + "; " + f.step.stream().map(s -> ex(s.expr)).collect(Collectors.joining(", ")) + ") " + st(f.body);
    }
    if (t instanceof JCWhileLoop) return "while (" + bare(((JCWhileLoop) t).cond) + ") " + st(((JCWhileLoop) t).body);
    if (t instanceof JCDoWhileLoop) return "do " + st(((JCDoWhileLoop) t).body) + " while (" + bare(((JCDoWhileLoop) t).cond) + ");";
    if (t instanceof JCBreak) return "break" + (((JCBreak) t).label == null ? "" : " " + ((JCBreak) t).label) + ";";
    if (t instanceof JCContinue) return "continue" + (((JCContinue) t).label == null ? "" : " " + ((JCContinue) t).label) + ";";
    if (t instanceof JCLabeledStatement) return ((JCLabeledStatement) t).label + ": " + st(((JCLabeledStatement) t).body);
    if (t instanceof JCSynchronized) return st(((JCSynchronized) t).body);   // один поток: замок не нужен
    if (t instanceof JCThrow) return "throw " + ex(((JCThrow) t).expr) + ";";
    if (t instanceof JCSkip) return ";";
    if (t instanceof JCSwitch) {
      JCSwitch s = (JCSwitch) t;
      StringBuilder b = new StringBuilder("switch (" + bare(s.selector) + ") {\n");
      for (JCCase c : s.cases) {
        if (c.caseKind != CaseTree.CaseKind.STATEMENT) throw no(t, "switch со стрелками");
        if (c.getExpressions().isEmpty()) b.append("default:\n");
        for (ExpressionTree e : c.getExpressions()) b.append("case " + ex((JCTree) e) + ":\n");
        for (JCStatement x : c.stats) b.append(st(x)).append("\n");
      }
      return b + "}";
    }
    if (t instanceof JCTry) {
      JCTry y = (JCTry) t;
      if (!y.resources.isEmpty() || y.catchers.size() > 1) throw no(t, "try с ресурсами или с двумя catch");
      return "try " + st(y.body) + (y.catchers.isEmpty() ? "" : " catch (" + id(y.catchers.get(0).param.name.toString()) + ") " + st(y.catchers.get(0).body)) + (y.finalizer == null ? "" : " finally " + st(y.finalizer));
    }
    throw no(t, "оператор");
  }
  static String bare(JCExpression e) { return ex(TreeInfo.skipParens(e)); }

  /* ---------- выражения ---------- */
  static boolean is(Type t, TypeTag... g) { Type u = types.unboxedTypeOrType(t); return Arrays.asList(g).contains(u.getTag()); }
  static boolean whole(Type t) { return is(t, TypeTag.INT, TypeTag.LONG, TypeTag.SHORT, TypeTag.BYTE); }
  static boolean str(Type t) { return t.tsym != null && t.tsym.getQualifiedName().toString().equals("java.lang.String"); }
  /** Кусок строки: null → «null», дробное — как в Java («5.0»), знак — буквой. */
  static String piece(JCExpression e) {
    if (e instanceof JCLiteral && str(e.type)) return ex(e);
    if (is(e.type, TypeTag.CHAR)) return "J.chr(" + ex(e) + ")";
    if (is(e.type, TypeTag.DOUBLE, TypeTag.FLOAT)) return "J.dstr(" + ex(e) + ")";
    return "J.str(" + ex(e) + ")";
  }
  static String kind(Type t) {
    Type e = types.erasure(t);
    for (Type x = e; x != null && x.tsym != null; ) {
      String q = x.tsym.getQualifiedName().toString();
      if (q.equals("java.util.Map.Entry")) return "Entry";
      break;
    }
    for (Type i : types.closure(e)) {
      String q = i.tsym.getQualifiedName().toString();
      if (q.equals("java.util.Map")) return "Map";
      if (q.equals("java.util.List")) return "List";
    }
    for (Type i : types.closure(e)) if (i.tsym.getQualifiedName().toString().equals("java.util.Collection")) return "Coll";
    return e.tsym.getSimpleName().toString();
  }
  static String lib(String name, String args) { used.add(name); return "J." + name + "(" + args + ")"; }

  static String ex(JCTree t) {
    if (t instanceof JCParens) return "(" + ex(((JCParens) t).expr) + ")";
    if (t instanceof JCLiteral) {
      Object v = ((JCLiteral) t).getValue();
      if (v instanceof String) return quote((String) v);
      if (v instanceof Character) return String.valueOf((int) (Character) v);
      if (v instanceof Double) { double d = (Double) v; return d == Math.rint(d) && Math.abs(d) < 1e15 ? String.valueOf((long) d) : String.valueOf(d); }
      return String.valueOf(v);
    }
    if (t instanceof JCIdent) {
      Symbol s = ((JCIdent) t).sym;
      if (((JCIdent) t).name.toString().equals("this")) return "this";
      if (s.kind == Kinds.Kind.TYP) return jsClass(s);
      if (s.getKind() == ElementKind.FIELD) return (s.isStatic() ? jsClass(s.owner) : "this") + "." + s.name;
      return id(s.name.toString());
    }
    if (t instanceof JCFieldAccess) {
      JCFieldAccess f = (JCFieldAccess) t;
      if (f.sym.kind == Kinds.Kind.TYP) return jsClass(f.sym);
      if (f.name.toString().equals("length") && f.selected.type.getTag() == TypeTag.ARRAY) return ex(f.selected) + ".length";
      if (f.sym.isStatic()) return ours(f.sym) ? jsClass(f.sym.owner) + "." + f.name : lib(f.sym.owner.name + "_" + f.name, "");
      return ex(f.selected) + "." + f.name;
    }
    if (t instanceof JCMethodInvocation) return call((JCMethodInvocation) t);
    if (t instanceof JCNewClass) {
      JCNewClass n = (JCNewClass) t;
      if (n.def != null) throw no(t, "безымянный класс");
      String as = args(n.args);
      if (ours(n.type.tsym)) return "new " + jsClass(n.type.tsym) + "(" + as + ")";
      if (throwable(n.type)) return "J.error(" + as + ")";
      return lib("new" + n.type.tsym.getSimpleName(), as);
    }
    if (t instanceof JCNewArray) {
      JCNewArray n = (JCNewArray) t;
      if (n.elems == null) throw no(t, "массив по размеру");
      return "[" + args(n.elems) + "]";
    }
    if (t instanceof JCArrayAccess) return ex(((JCArrayAccess) t).indexed) + "[" + ex(((JCArrayAccess) t).index) + "]";
    if (t instanceof JCAssign) return ex(((JCAssign) t).lhs) + " = " + ex(((JCAssign) t).rhs);
    if (t instanceof JCAssignOp) {
      JCAssignOp o = (JCAssignOp) t;
      String op = o.getOperator().name.toString();
      if (str(o.lhs.type)) return ex(o.lhs) + " += " + piece(o.rhs);
      if (op.equals("+") || op.equals("-")) { if (whole(o.lhs.type) && !whole(o.rhs.type)) throw no(t, "целое += дробное"); return ex(o.lhs) + " " + op + "= " + ex(o.rhs); }
      throw no(t, "присваивание с " + op);
    }
    if (t instanceof JCUnary) {
      String op = ((JCUnary) t).getOperator().name.toString(), a = ex(((JCUnary) t).arg);
      switch (t.getTag()) {
        case PREINC: return "++" + a;
        case PREDEC: return "--" + a;
        case POSTINC: return a + "++";
        case POSTDEC: return a + "--";
        case NOT: return "!" + a;
        case NEG: return "-" + a;
        case POS: return "+" + a;
        default: throw no(t, op);
      }
    }
    if (t instanceof JCBinary) {
      JCBinary o = (JCBinary) t;
      String op = o.getOperator().name.toString(), a = ex(o.lhs), b = ex(o.rhs);
      if (op.equals("+") && str(o.type)) return piece(o.lhs) + " + " + piece(o.rhs);
      if (op.equals("/")) return whole(o.lhs.type) && whole(o.rhs.type) ? "Math.trunc(" + a + " / " + b + ")" : a + " / " + b;
      if (op.equals("==") || op.equals("!=")) return a + " " + op + "= " + b;
      if (Arrays.asList("+", "-", "*", "%", "<", ">", "<=", ">=", "&&", "||").contains(op)) return a + " " + op + " " + b;
      throw no(t, "действие " + op);
    }
    if (t instanceof JCConditional) { JCConditional c = (JCConditional) t; return ex(c.cond) + " ? " + ex(c.truepart) + " : " + ex(c.falsepart); }
    if (t instanceof JCInstanceOf) {
      JCInstanceOf i = (JCInstanceOf) t;
      if (!(i.pattern instanceof JCExpression)) throw no(t, "instanceof с именем");
      return lib("is" + ((JCExpression) i.pattern).type.tsym.getSimpleName(), ex(i.expr));
    }
    if (t instanceof JCTypeCast) {
      JCTypeCast c = (JCTypeCast) t;
      if (c.type.isPrimitive() && whole(c.type) && is(c.expr.type, TypeTag.DOUBLE, TypeTag.FLOAT)) return "Math.trunc(" + ex(c.expr) + ")";
      if (is(c.type, TypeTag.CHAR) || is(c.expr.type, TypeTag.CHAR)) throw no(t, "приведение знака");
      return ex(c.expr);
    }
    if (t instanceof JCLambda) {
      JCLambda l = (JCLambda) t;
      String ps = l.params.stream().map(p -> id(p.name.toString())).collect(Collectors.joining(", "));
      return "(" + ps + ") => " + (l.body instanceof JCExpression ? "(" + ex(l.body) + ")" : st(l.body));
    }
    throw no(t, "выражение");
  }
  static boolean throwable(Type t) {
    for (Type i : types.closure(types.erasure(t))) if (i.tsym.getQualifiedName().toString().equals("java.lang.Throwable")) return true;
    return false;
  }
  static String args(List<JCExpression> l) { return l.stream().map(Java2Js::ex).collect(Collectors.joining(", ")); }
  static String quote(String s) {
    StringBuilder b = new StringBuilder("\"");
    for (char c : s.toCharArray()) {
      if (c == '"' || c == '\\') b.append('\\').append(c);
      else if (c < 0x20 || c == 0x2028 || c == 0x2029) b.append(String.format("\\u%04x", (int) c));
      else b.append(c);
    }
    return b.append('"').toString();
  }

  static String call(JCMethodInvocation t) {
    Symbol.MethodSymbol s = (Symbol.MethodSymbol) TreeInfo.symbol(t.meth);
    String as = args(t.args), n = s.name.toString();
    if (s.isVarArgs() && t.varargsElement == null) {
      List<JCExpression> l = t.args;
      as = args(l.subList(0, l.size() - 1)) + (l.size() > 1 ? ", " : "") + "..." + ex(l.get(l.size() - 1));
    }
    JCExpression recv = t.meth instanceof JCFieldAccess ? ((JCFieldAccess) t.meth).selected : null;
    if (ours(s)) {
      if (s.isStatic()) return jsClass(s.owner) + "." + mn(s) + "(" + as + ")";
      if ((s.owner.flags() & Flags.INTERFACE) != 0) return ex(recv) + "(" + as + ")";   // слушатель — просто функция
      return (recv == null ? "this" : ex(recv)) + "." + mn(s) + "(" + as + ")";
    }
    if (s.isStatic()) {
      if (n.equals("valueOf") && str(s.owner.type)) return piece(t.args.get(0));
      return lib(s.owner.name + "_" + n, as);
    }
    if (n.equals("toString") && !s.owner.name.toString().startsWith("StringBu")) return piece(recv);
    if (n.equals("equals")) return lib("equals", ex(recv) + ", " + as);
    String k = kind(recv.type);
    if (n.equals("remove") && k.equals("List") && s.params().get(0).type.isPrimitive()) n = "removeAt";
    if (n.equals("append")) as = piece(t.args.get(0));
    return lib(k + "_" + n, ex(recv) + (as.isEmpty() ? "" : ", " + as));
  }
}
