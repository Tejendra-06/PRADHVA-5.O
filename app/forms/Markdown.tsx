import Markdown, { type Components } from "react-markdown";
import remarkBreaks from "remark-breaks";
import remarkGfm from "remark-gfm";

const components: Components = {
  // The form's title is the page's only h1.
  h1: ({ children }) => <h2>{children}</h2>,
  a: ({ href, title, children }) => <a href={href} title={title} target="_blank" rel="noopener noreferrer">{children}</a>,
};

/** Shows Markdown as formatted text. HTML in it is not run, and single line breaks are kept. */
export default function FormattedText({ text }: { text: string }) {
  return (
    <div className="tool-formatted">
      <Markdown remarkPlugins={[remarkGfm, remarkBreaks]} components={components}>{text}</Markdown>
    </div>
  );
}
