/* ===== 启动 ===== */
document.addEventListener('DOMContentLoaded', () => {
  initShell();
  showIntro();
  // 浏览器关闭前自动保存
  window.addEventListener('beforeunload', () => {
    if (G.started) saveGame(true);
  });
});
