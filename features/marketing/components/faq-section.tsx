import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Section } from "./section";

const faqs = [
  {
    question: "Is this a real product?",
    answer:
      "It's a portfolio project, so there is no company or paid plan behind it. Everything you see works, and the code is public.",
  },
  {
    question: "What happens in the demo?",
    answer:
      "You get a temporary guest account and your own copy of a sample workspace. Nobody else can see it. It expires after 24 hours, or as soon as you create an account.",
  },
  {
    question: "Is the demo's AI real?",
    answer:
      "Yes. Summaries and rewrites come from a live model, so they can take a few seconds. The text they work on is sent to OpenRouter, so don't paste anything confidential.",
  },
  {
    question: "Can I use it with my team?",
    answer:
      "You can create an account and invite people with a link. The app sends no email, so there is no password reset if you forget yours.",
  },
  {
    question: "Can I run it myself?",
    answer: "Yes. The README covers the setup, from the local database to deployment.",
  },
];

export function FaqSection() {
  return (
    <div className="border-t">
      <Section id="faq" title="Questions" description="What to know before you try it.">
        <Accordion className="max-w-3xl divide-y border-y">
          {faqs.map(({ question, answer }) => (
            <AccordionItem key={question} value={question}>
              <AccordionTrigger className="py-5 text-base">{question}</AccordionTrigger>
              <AccordionContent>
                <p className="max-w-2xl pb-1 text-base text-muted-foreground">{answer}</p>
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </Section>
    </div>
  );
}
