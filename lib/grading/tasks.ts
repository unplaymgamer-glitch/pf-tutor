// Test cases for every runnable "Write the code" question, keyed "w<week>/<topic>#<question id>".
// Every expected output is checked against the lesson's model answer with g++ (scripts/verify-tasks.mts).
import type { CodeTaskDef, TaskTest } from "./grade";

// <string> only where strings are used: Basic mode cannot load it, and most questions do not need it.
const wrap = (body: string) => `#include <iostream>\n${/\bstring\b/.test(body) ? "#include <string>\n" : ""}using namespace std;\n${body}`;
const PROGRAM = "#include <iostream>\nusing namespace std;\n\nint main() {\n    // write your code here\n\n    return 0;\n}\n";
const FRAGMENT = "// write your code here\n";

type Opt = Partial<Omit<CodeTaskDef, "note" | "tests">>;
const t = (stdin: string, ...out: string[]): TaskTest => ({ stdin, out: out.join("\n") });
const out = (...lines: string[]): TaskTest[] => [{ out: lines.join("\n") }];
/** A whole program written by the student. */
const program = (note: string, tests: TaskTest[], o: Opt = {}): CodeTaskDef => ({ note, tests, starter: PROGRAM, ...o });
/** Only some statements; they run inside main() after `setup`, and `after` prints the result. */
const inMain = (note: string, setup: string, after: string, tests: TaskTest[], o: Opt = {}): CodeTaskDef =>
  ({ note, tests, starter: FRAGMENT, template: wrap(`${o.template ?? ""}int main() {\n${setup}\n//@@\n${after}\nreturn 0;\n}\n`), ...omit(o) });
/** Functions or types only; our main() calls them. */
const outside = (note: string, before: string, main: string, tests: TaskTest[], o: Opt = {}): CodeTaskDef =>
  ({ note, tests, starter: FRAGMENT, template: wrap(`${before}\n//@@\nint main() {\n${main}\nreturn 0;\n}\n`), ...o });
const omit = (o: Opt): Opt => { const rest = { ...o }; delete rest.template; return rest; };

const NO_LOOPS = [{ re: /\b(for|while|goto)\b/, say: "Do this without a loop." }];
const HEAP = [{ re: /\bnew\b/, say: "Use new to get the memory." }, { re: /\bdelete\b/, say: "Free the memory with delete." }];
const WRITES_FILE = [{ re: /\bofstream\b|\bfstream\b/, say: "Write the file with ofstream." }, { re: /\bifstream\b|\bfstream\b/, say: "Read it back with ifstream." }];
const ARRAY_IN = (name: string, n: number) => `for (int q = 0; q < ${n}; q++) cin >> ${name}[q];`;
const PRINT_ROW = (name: string, n: string) => `for (int q = 0; q < ${n}; q++) cout << ${name}[q] << " ";`;
const PRINT_GRID = (name: string, r: number, c: number) => `for (int q = 0; q < ${r}; q++) { for (int z = 0; z < ${c}; z++) cout << ${name}[q][z] << " "; cout << endl; }`;

export const TASKS: Record<string, CodeTaskDef> = {
  "w1/arithmetic-operators#p7": program("Print exactly like this: 1 h 20 m 25 s", out("1 h 20 m 25 s")),
  "w1/comments#p7": program("Print: Welcome to UMT", out("Welcome to UMT"), { need: [] }),
  "w1/input-output#p7": program("Read length, then width. Print: Area = 20", [t("4 5", "Area = 20"), t("12 3", "Area = 36")]),
  "w1/pdlc#p7": program("Read price, then quantity (whole numbers). Print: Total bill = 1000", [t("250 4", "Total bill = 1000"), t("99 3", "Total bill = 297")]),
  "w1/programming-languages#p7": program("Print only the result.", out("15")),
  "w1/variables-data-types#p7": program("Use the title C++ Basics, 250 pages and price 899.5.", out("C++ Basics", "250", "899.5")),

  "w2/if-else-if-ladder#p6": program("Read the bill. Print like this: Pay: 2400", [t("3000", "Pay: 2400"), t("2000", "Pay: 1800"), t("800", "Pay: 800")]),
  "w2/if-else-statement#p7": program("Read the ticket price first, then your money. Print Buy or Not enough.", [t("500 600", "Buy"), t("500 500", "Buy"), t("500 100", "Not enough")]),
  "w2/if-statement#p7": program("Print Positive, or nothing at all.", [t("5", "Positive"), t("-2"), t("0")]),
  "w2/logical-operators#p8": program("Print Discount or Full price.", [t("8", "Discount"), t("60", "Discount"), t("12", "Full price")]),
  "w2/nested-if#p6": program("Print Positive even, Positive odd or Not positive.", [t("4", "Positive even"), t("7", "Positive odd"), t("0", "Not positive")]),
  "w2/relational-operators#p7": program("Print 1 or 0.", [t("5 5", "1"), t("3 4", "0")]),
  "w2/switch-statement#p7": program("Print like this: Price: Rs 250 (or Invalid choice).", [t("1", "Price: Rs 250"), t("3", "Price: Rs 50"), t("9", "Invalid choice")], { need: [{ re: /\bswitch\b/, say: "Use a switch statement." }] }),
  "w2/ternary-operator#p7": program("Print like this: 10 is even", [t("10", "10 is even"), t("7", "7 is odd")], { need: [{ re: /\?/, say: "Use the ternary operator ?:" }] }),
  "w2/ternary-operator#p8": program("Print like this: Smallest = 2", [t("5 2 9", "Smallest = 2"), t("1 1 3", "Smallest = 1"), t("9 8 -4", "Smallest = -4")], { forbid: [{ re: /\bif\b/, say: "Use only the ternary operator, no if." }] }),

  "w3/break-continue#p6": program("Print like this: 7 is prime (or 9 is not prime).", [t("7", "7 is prime"), t("9", "9 is not prime"), t("1", "1 is not prime"), t("2", "2 is prime")]),
  "w3/do-while-loop#p8": program("Keep reading until the number is positive. Then print like this: You entered 7", [t("-3 0 7", "You entered 7"), t("12", "You entered 12")]),
  "w3/for-loop#p8": program("Print only the sum.", [t("5", "15"), t("1", "1"), t("100", "5050")]),
  "w3/goto-statement#p6": program("Print 5 4 3 2 1 on one line.", out("5 4 3 2 1"), { full: true, need: [{ re: /\bgoto\b/, say: "Use a label and goto." }], forbid: [{ re: /\b(for|while)\b/, say: "Do not use for or while." }] }),
  "w3/while-loop#p8": program("Print only the number of digits.", [t("4827", "4"), t("7", "1"), t("1000000", "7")]),

  "w4/array-input-output#p7": program("Print the 5 numbers in reverse on one line.", [t("1 2 3 4 5", "5 4 3 2 1"), t("9 0 -1 8 2", "2 8 -1 0 9")]),
  "w4/array-operations#p7": program("Print like this: Above average: 2", [t("10 20 30 40 50", "Above average: 2"), t("5 5 5 5 5", "Above average: 0"), t("1 1 1 1 100", "Above average: 1")]),
  "w4/arrays-intro#p7": program("Print First: 12 and Last: 18 on two lines.", out("First: 12", "Last: 18")),
  "w4/character-arrays#p8": program("Print only the reversed word.", [t("Lahore", "erohaL"), t("UMT", "TMU")]),
  "w4/linear-search#p7": program("Read the key and print only the index (or -1).", [t("3", "3"), t("5", "0"), t("9", "-1")]),
  "w4/min-max#p7": program("Print like this: Min = 3 at index 1", [t("7 3 9 4 8", "Min = 3 at index 1"), t("-1 0 1 2 -5", "Min = -5 at index 4")]),

  "w5/bubble-sort#p7": inMain("a and N are already declared and filled. Write only the sorting loops; we print the array.", "int a[100]; int N; cin >> N;\nfor (int q = 0; q < N; q++) cin >> a[q];", PRINT_ROW("a", "N"), [t("5 3 9 1 7 4", "9 7 4 3 1"), t("3 1 2 3", "3 2 1")]),
  "w5/nested-loops#p7": program("One table per line, numbers separated by spaces.", [t("2", "1 2 3 4 5 6 7 8 9 10", "2 4 6 8 10 12 14 16 18 20"), t("3", "1 2 3 4 5 6 7 8 9 10", "2 4 6 8 10 12 14 16 18 20", "3 6 9 12 15 18 21 24 27 30")]),
  "w5/pattern-generation#p6": inMain("n is already read. Write only the loops. Use * and single spaces inside the square.", "int n; cin >> n;", "", [t("4", "****", "*  *", "*  *", "****"), t("3", "***", "* *", "***"), t("1", "*")], { exact: true }),
  "w5/selection-sort#p7": inMain("int a[5] is already declared and filled. Write only the sorting loops; we print the array.", `int a[5];\n${ARRAY_IN("a", 5)}`, PRINT_ROW("a", "5"), [t("9 4 7 1 3", "1 3 4 7 9"), t("5 4 3 2 1", "1 2 3 4 5")]),
  "w5/series-and-sequences#p6": inMain("n is already read. Write only the loop.", "int n; cin >> n;", "", [t("5", "1 3 5 7 9"), t("1", "1")]),

  "w6/matrix-addition-transpose#p8": inMain("A and B are filled. Declare int C[2][3] and fill it; we print C.", `int A[2][3], B[2][3];\nfor (int q = 0; q < 2; q++) for (int z = 0; z < 3; z++) cin >> A[q][z];\nfor (int q = 0; q < 2; q++) for (int z = 0; z < 3; z++) cin >> B[q][z];`, PRINT_GRID("C", 2, 3), [t("1 2 3 4 5 6  6 5 4 3 2 1", "7 7 7", "7 7 7"), t("1 0 2 0 3 0  0 5 0 5 0 5", "1 5 2", "5 3 5")]),
  "w6/matrix-multiplication#p7": inMain("A, B and int C[2][2] are already declared. Write only the loops; we print C.", `int A[2][3], B[3][2], C[2][2];\nfor (int q = 0; q < 2; q++) for (int z = 0; z < 3; z++) cin >> A[q][z];\nfor (int q = 0; q < 3; q++) for (int z = 0; z < 2; z++) cin >> B[q][z];`, PRINT_GRID("C", 2, 2), [t("1 2 3 4 5 6  7 8 9 10 11 12", "58 64", "139 154"), t("1 2 3 4 5 6  1 0 0 1 0 0", "1 2", "4 5")]),
  "w6/matrix-search-count-type#p8": inMain("m is already filled. Write the loops and print the count.", `int m[3][3];\nfor (int q = 0; q < 3; q++) for (int z = 0; z < 3; z++) cin >> m[q][z];`, "", [t("51 10 60 50 90 0 100 49 55", "5"), t("1 2 3 4 5 6 7 8 9", "0")]),
  "w6/three-d-arrays#p8": inMain("a is already filled. Write the loops and print the sum.", `int a[2][3][4];\nfor (int q = 0; q < 24; q++) cin >> a[q / 12][q / 4 % 3][q % 4];`, "", [t("1 2 3 4 5 6 7 8 9 10 11 12 13 14 15 16 17 18 19 20 21 22 23 24", "300"), t("2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2", "48")]),
  "w6/two-d-arrays#p7": inMain("Declare int m[2][3] and read it; we print it.", "", PRINT_GRID("m", 2, 3), [t("1 2 3 4 5 6", "1 2 3", "4 5 6"), t("9 8 7 6 5 4", "9 8 7", "6 5 4")]),

  "w7/function-types#p7": program("Write the function and main. Print only the result.", [t("7", "3.5"), t("10", "5")], { need: [{ re: /\bdouble\s+half\s*\(/, say: "Write a function double half(int n)." }] }),
  "w7/functions-intro#p7": program("Read l, then w. Print like this: Area = 24", [t("6 4", "Area = 24"), t("3 3", "Area = 9")], { need: [{ re: /\bint\s+area\s*\(/, say: "Write a function int area(int l, int w)." }] }),
  "w7/parameters-arguments#p8": program("Print only the result.", [t("2 3", "35"), t("1 1", "2")], { need: [{ re: /\bcube\s*\(/, say: "Write and use a function cube." }] }),
  "w7/pass-by-value-reference#p7": program("Print the sum and the difference on one line.", out("13 5"), { need: [{ re: /int\s*&/, say: "Pass sum and diff by reference (int &)." }] }),
  "w7/static-and-scope#p8": program("Print the three numbers on one line.", out("1 2 3"), { full: true, need: [{ re: /\bstatic\b/, say: "Use a static variable." }] }),

  "w8/default-arguments#p7": outside("Write only the prototype and the definition of discount. Our main() calls discount(price) and discount(price, 25).", "", "double price; cin >> price;\ncout << discount(price) << endl;\ncout << discount(price, 25) << endl;", [t("2000", "1800", "1500"), t("500", "450", "375")],
    { full: true, solution: "double discount(double price, double percent = 10);\ndouble discount(double price, double percent) { return price - price * percent / 100; }" }),
  "w8/function-overloading#p7": outside("Write only the two bigger functions. Our main() calls them.", "", "int a, b; double x, y; cin >> a >> b >> x >> y;\ncout << bigger(a, b) << endl;\ncout << bigger(x, y) << endl;", [t("3 8 2.5 1.5", "8", "2.5"), t("10 -2 0.5 7.5", "10", "7.5")],
    { solution: "int bigger(int a, int b) { return a > b ? a : b; }\ndouble bigger(double a, double b) { return a > b ? a : b; }" }),
  "w8/function-prototype#p8": program("main() first, isEven after it. Print Even or Odd.", [t("4", "Even"), t("7", "Odd")], { need: [{ re: /bool\s+isEven\s*\(\s*int\s*\w*\s*\)\s*;/, say: "Put the prototype bool isEven(int n); before main." }] }),

  "w9/memory-and-addresses#p7": program("Print only the number of bytes.", out("8"), { need: [{ re: /\bsizeof\b/, say: "Use sizeof." }] }),
  "w9/pass-by-address#p7": program("Print the sum and the product on one line.", out("13 42"), { need: [{ re: /int\s*\*/, say: "Pass pointers (int *) to calc." }] }),
  "w9/pointer-arithmetic#p7": program("Print only the sum.", out("15"), { need: [{ re: /\*\s*\(\s*p\s*\+/, say: "Read the elements with *(p + i)." }] }),
  "w9/what-is-a-pointer#p7": program("Print only the new score.", out("50"), { need: [{ re: /\*\s*ptr\s*(\+=|=|\+\+)|\(\s*\*\s*ptr\s*\)/, say: "Change score through *ptr." }] }),

  "w10/array-to-function#p8": outside("Write only the function countEven(const int a[], int n). Our main() calls it.", "", "int a[100], n; cin >> n;\nfor (int q = 0; q < n; q++) cin >> a[q];\ncout << countEven(a, n) << endl;", [t("4 1 2 3 4", "2"), t("5 1 3 5 7 9", "0"), t("3 -2 0 8", "3")]),
  "w10/arrays-and-pointers#p7": inMain("int a[5] = {3, 1, 4, 1, 5} is already declared. Write the pointer code with no [ ].", "int a[5] = {3, 1, 4, 1, 5};", "", out("3 1 4 1 5"),
    { forbid: [{ re: /\[/, say: "Do not use [ ], only the pointer and *p." }], need: [{ re: /\*/, say: "Use a pointer." }], solution: "int *p = a;\nfor (int i = 0; i < 5; i++) { cout << *p << \" \"; p++; }" }),
  "w10/dynamic-arrays#p7": program("Print only the largest number.", [t("3 4 9 2", "9"), t("2 -5 -8", "-5")], { need: HEAP }),
  "w10/dynamic-memory-allocation#p6": inMain("Write only the statements.", "", "", out("5"), { need: HEAP }),

  "w11/recursion-examples#p8": outside("Write only the recursive function countDigits. Our main() calls it.", "", "int n; cin >> n;\ncout << countDigits(n) << endl;", [t("472", "3"), t("5", "1"), t("100000", "6")], { forbid: NO_LOOPS }),
  "w11/recursion#p8": outside("Write only the recursive function countUp. Our main() calls it.", "", "int n; cin >> n;\ncountUp(n);", [t("3", "1 2 3"), t("1", "1"), t("6", "1 2 3 4 5 6")], { forbid: NO_LOOPS }),
  "w11/string-operations#p8": inMain("s is already read. Make rev; we print it.", "string s; cin >> s;", "cout << rev << endl;", [t("Lahore", "erohaL"), t("a", "a")]),
  "w11/strings-in-cpp#p8": inMain("s is already read. Write only the loop.", "string s; cin >> s;", "", [t("C++", "C", "+", "+"), t("PF", "P", "F")]),

  "w12/array-of-structures#p8": inMain("list and N are already filled. Write only the loop.", "Student list[50]; int N; cin >> N;\nfor (int q = 0; q < N; q++) cin >> list[q].name >> list[q].cgpa;", "", [t("3 Ali 3.5 Sara 2.9 Bilal 3.0", "Ali", "Bilal"), t("2 Hina 3.9 Umar 1.0", "Hina")], { template: "struct Student { string name; double cgpa; };\n" }),
  "w12/declaring-structures#p8": inMain("struct Student is already declared. Write the statements for s1 and s2; we print them.", "", "cout << s1.id << \" \" << s1.name << \" \" << s1.cgpa << endl;\ncout << s2.id << \" \" << s2.name << \" \" << s2.cgpa << endl;", out("1 Ali 3.5", "2 Ali 3.5"), { template: "struct Student { int id; string name; double cgpa; };\n" }),
  "w12/operations-on-members#p8": inMain("s is already filled. Write the one statement; we print s.average.", `Student s;\n${ARRAY_IN("s.marks", 3)}`, "cout << s.average << endl;", [t("80 90 100", "90"), t("1 2 2", "1.66667")], { template: "struct Student { int marks[3]; double average; };\n" }),
  "w12/purpose-of-structures#p7": outside("Write only the struct and the variable e. Our main() fills and prints e.", "", "e.empId = 7; e.name = \"Sara\"; e.salary = 50000;\ncout << e.empId << \" \" << e.name << \" \" << e.salary << endl;", out("7 Sara 50000")),

  "w13/array-of-structures-to-function#p6": outside("Write only the function total. struct Student { string name; int marks; } is declared.", "struct Student { string name; int marks; };", "Student list[50]; int n; cin >> n;\nfor (int q = 0; q < n; q++) cin >> list[q].name >> list[q].marks;\ncout << total(list, n) << endl;", [t("3 a 10 b 20 c 30", "60"), t("1 x 0", "0")]),
  "w13/member-functions#p6": outside("Write only struct Item with show(). Our main() fills an Item and calls show().", "", "Item it; cin >> it.name >> it.price;\nit.show();", [t("Pen 30", "Pen: Rs. 30"), t("Book 150.5", "Book: Rs. 150.5")]),
  "w13/passing-structures#p6": outside("Write only struct Person and the function birthday. Our main() calls birthday(p).", "", "Person p; cin >> p.name >> p.age;\nbirthday(p);\ncout << p.name << \" \" << p.age << endl;", [t("Ali 19", "Ali 20"), t("Sara 0", "Sara 1")]),
  "w13/returning-structures#p6": outside("Write only struct Rect and the function makeRect. Our main() calls it.", "", "double w, h; cin >> w >> h;\nRect r = makeRect(w, h);\ncout << r.width << \" \" << r.height << endl;", [t("3 4.5", "3 4.5"), t("10 2", "10 2")]),

  "w14/reading-files#p8": program("Print like this: Largest: 90", out("Largest: 90"), { need: WRITES_FILE }),
  "w14/searching-in-files#p8": program("Print like this: Pen: 2 time(s), total 45", out("Pen: 2 time(s), total 45"), { need: WRITES_FILE }),
  "w14/why-files#p8": program("Print only the city name read from the file.", out("Lahore"), { need: WRITES_FILE }),
  "w14/writing-files#p8": program("Print each value on its own line.", out("12.5", "40", "7.75"), { need: WRITES_FILE }),

  "w16/choosing-a-project#p7": program("Print the id and the title on one line.", out("7 Algorithms"), { need: [{ re: /\bstruct\s+Book\b/, say: "Write a struct called Book." }] }),
  "w16/presentation-checklist#p7": inMain("int age is already declared. Read until it is valid, then print like this: Accepted: 20", "int age;", "", [t("0 150 20", "Accepted: 20"), t("120", "Accepted: 120")]),
};
