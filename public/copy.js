(() => {
  const { copy = "Copy", copied = "Copied" } = document.body.dataset;
  for (const pre of document.querySelectorAll("pre")) {
    const code = pre.querySelector("code") ?? pre;
    const button = document.createElement("button");
    button.type = "button";
    button.className = "copy";
    button.textContent = copy;
    button.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(code.textContent);
        button.textContent = copied;
        setTimeout(() => {
          button.textContent = copy;
        }, 1600);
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
