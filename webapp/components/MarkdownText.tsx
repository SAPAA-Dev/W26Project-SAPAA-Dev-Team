import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeRaw from "rehype-raw";

interface MarkdownTextProps {
  content: string | null | undefined;
  className?: string;
}

export default function MarkdownText({ content, className }: MarkdownTextProps) {
  if (!content) return null;

  return (
    <span className={className}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[rehypeRaw]}
        allowedElements={["p", "strong", "em", "a", "u"]}
        unwrapDisallowed
        components={{
          p: ({ children }) => <span>{children}</span>,
          a: ({ href, children }) => {
            if (!href || (/^[a-z][a-z\d+.-]*:/i.test(href) && !/^(https?:\/\/|mailto:|tel:)/i.test(href))) {
              return <span>{children}</span>;
            }
            const url = /^(https?:\/\/|mailto:|tel:)/i.test(href) ? href : `https://${href.replace(/^\/\//, '')}`;
            return (
              <a
                href={url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-brand-primary underline hover:text-brand-deep"
              >
                {children}
              </a>
            );
          },
        }}
      >
        {content}
      </ReactMarkdown>
    </span>
  );
}
