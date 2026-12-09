export function SearchDialogFooter() {
  return (
    <footer className="search-dialog__footer">
      <span>
        <kbd>↑</kbd>
        <kbd>↓</kbd> Navigate
      </span>
      <span>
        <kbd>↵</kbd> Select
      </span>
      <span className="search-dialog__footer-close">
        <kbd>Esc</kbd> Close
      </span>
    </footer>
  );
}
