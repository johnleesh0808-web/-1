const readline = require("readline");

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});

console.log("=== 초간단 Node.js 계산기 ===");

rl.question("첫 번째 숫자를 입력하세요: ", (num1) => {
  rl.question("연산자를 입력하세요 (+, -, *, /): ", (operator) => {
    rl.question("두 번째 숫자를 입력하세요: ", (num2) => {
      const a = Number(num1);
      const b = Number(num2);
      let result;

      if (Number.isNaN(a) || Number.isNaN(b)) {
        console.log("오류: 올바른 숫자를 입력해 주세요.");
      } else if (operator === "+") {
        result = a + b;
      } else if (operator === "-") {
        result = a - b;
      } else if (operator === "*") {
        result = a * b;
      } else if (operator === "/") {
        result = b === 0 ? "0으로 나눌 수 없습니다." : a / b;
      } else {
        console.log("오류: +, -, *, / 중 하나를 입력해 주세요.");
      }

      if (result !== undefined) {
        console.log(`결과: ${a} ${operator} ${b} = ${result}`);
      }

      rl.close();
    });
  });
});