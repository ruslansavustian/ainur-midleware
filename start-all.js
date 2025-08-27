const { spawn } = require("child_process");
const path = require("path");

console.log("🚀 Запуск Ainur Middleware с Mock API...");
console.log("=" * 50);

// Функция для запуска процесса
function startProcess(command, args, name) {
  console.log(`📦 Запуск ${name}...`);

  const process = spawn(command, args, {
    stdio: "pipe",
    shell: true,
  });

  process.stdout.on("data", (data) => {
    console.log(`[${name}] ${data.toString().trim()}`);
  });

  process.stderr.on("data", (data) => {
    console.error(`[${name} ERROR] ${data.toString().trim()}`);
  });

  process.on("close", (code) => {
    console.log(`[${name}] Процесс завершен с кодом ${code}`);
  });

  return process;
}

// Запуск Mock API сервера
const mockApi = startProcess("node", ["mock-api-server.js"], "Mock API");

// Ждем немного для запуска API
setTimeout(() => {
  console.log("\n⏳ Ожидание запуска Mock API...");

  // Запуск Electron приложения
  setTimeout(() => {
    console.log("\n🖥️ Запуск Electron приложения...");
    const electron = startProcess("npm", ["run", "dev"], "Electron");

    // Обработка завершения
    process.on("SIGINT", () => {
      console.log("\n🛑 Остановка всех процессов...");
      mockApi.kill();
      electron.kill();
      process.exit(0);
    });
  }, 2000);
}, 1000);

console.log("\n💡 Для остановки нажмите Ctrl+C");
