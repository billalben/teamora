/** Shared by the editor and sent messages, so text looks the same before and after sending. */
export const RICH_TEXT_CLASS = [
  "prose prose-sm max-w-none leading-normal wrap-break-word text-foreground dark:prose-invert",
  "prose-headings:my-1 prose-headings:text-base prose-p:my-0 prose-li:my-0 prose-ul:my-1 prose-ol:my-1",
  "prose-blockquote:my-1 prose-hr:my-2 marker:text-primary prose-a:text-primary",
  "prose-pre:my-1 prose-pre:border prose-pre:bg-code prose-pre:text-foreground",
  "prose-code:before:content-none prose-code:after:content-none",
  "[&_[data-type=mention]]:rounded-sm [&_[data-type=mention]]:bg-accent [&_[data-type=mention]]:px-0.5",
  "[&_[data-type=mention]]:font-medium [&_[data-type=mention]]:text-accent-foreground",
  "[&_[data-type=mention][data-self]]:bg-primary [&_[data-type=mention][data-self]]:text-primary-foreground",
  "[&_:not(pre)>code]:rounded-sm [&_:not(pre)>code]:bg-muted [&_:not(pre)>code]:px-1 [&_:not(pre)>code]:py-0.5",
].join(" ");
