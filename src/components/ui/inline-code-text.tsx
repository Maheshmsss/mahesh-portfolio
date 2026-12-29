/**
 * Renders a plain string where backtick-delimited segments become inline code.
 * Keeps committed evidence text readable without introducing a Markdown parser
 * or raw HTML into project pages.
 */
export function InlineCodeText({ text }: { text: string }) {
  const parts = text.split("`");
  return (
    <>
      {parts.map((part, index) =>
        index % 2 === 1 ? (
          <code key={index} className="inline-code">
            {part}
          </code>
        ) : (
          <span key={index}>{part}</span>
        ),
      )}
    </>
  );
}
