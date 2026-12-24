(() => {
  const { copy = "Copy", copied = "Copied" } = document.body.dataset;
  for (const pre of document.querySelectorAll("pre")) {
    const code = pre.querySelector("code") ?? pre;
    const [command] = code.textContent.split("\n");
    const button = document.createElement("button");
    const show = (state) => {
      button.textContent = state;
      button.setAttribute("aria-label", `${state}: ${command}`);
    };
    button.type = "button";
    button.className = "copy";
    show(copy);
    button.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(code.textContent);
        show(copied);
        setTimeout(show, 1600, copy);
      } catch {
        const range = document.createRange();
        range.selectNodeContents(code);
        getSelection()?.removeAllRanges();
        getSelection()?.addRange(range);
      }
    });
    pre.append(button);
  }
})();
