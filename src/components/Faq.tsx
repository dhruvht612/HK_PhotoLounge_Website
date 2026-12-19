import { FAQ } from "../data/faq";

/** Layout from Watermelon UI faq-5. Sharing a `name` makes each group open one answer at a time. */
export function Faq() {
  return (
    <section id="faq" className="faq" aria-label="Frequently asked questions">
      <div className="wrap">
        {FAQ.map((group, g) => (
          <div key={group.title} className="faq__group">
            <div className="faq__head">
              <h2>{group.title}</h2>
              <p className="body-l">{group.intro}</p>
            </div>
            <div>
              {group.items.map((item) => (
                <details key={item.question} name={`faq-${g}`}>
                  <summary>{item.question}</summary>
                  <div className="faq__answer">
                    <p>{item.answer}</p>
                    {item.link && <a href={item.link.href}>{item.link.label}</a>}
                  </div>
                </details>
              ))}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
