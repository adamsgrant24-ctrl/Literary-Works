import {useState} from 'react';
import {ArrowUpRight} from 'lucide-react';
import {BOOKS, SOCIAL_LINKS, TRILOGY_BUNDLE} from './data/literature';
import {GmailSection} from './components/GmailSection';

export default function App() {
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  const markFailed = (id: string) => {
    setFailedImages((prev) => ({...prev, [id]: true}));
  };

  return (
    <div className="min-h-screen bg-[#f4f1ea] text-[#111111]">
      <div className="h-[14px] w-full bg-[#111111]" aria-hidden="true" />

      <main className="mx-auto max-w-[1100px] px-5 pt-12 pb-16 text-center sm:px-8">
        <header>
          <div className="flex flex-col items-center justify-center gap-4 sm:flex-row sm:gap-6">
            <img
              src="/assets/aistudio/image_8dcdc47d.png"
              alt="Don Aza-Khem"
              className="h-20 w-20 shrink-0 border border-[#111111] object-cover object-top sm:h-24 sm:w-24"
            />
            <div className="text-center sm:text-left">
              <h1
                className="text-balance font-editorial-sans font-extrabold tracking-[0.08em] text-[#111111]"
                style={{fontSize: 'clamp(28px, 5vw, 52px)', lineHeight: 1.05}}
              >
                DON AZA-KHEM
              </h1>
              <p className="mt-2 font-editorial-sans text-[12px] tracking-[0.28em] text-[#555555] uppercase">
                AUTHOR • DIRECTOR • CAPE TOWN, SOUTH AFRICA
              </p>
            </div>
          </div>
          <div className="my-[34px] h-px w-full bg-[#111111]" />
        </header>

        {/* Complete Trilogy Centerpiece */}
        <section aria-label="The Aura Trilogy">
          <a
            href={TRILOGY_BUNDLE.url}
            target="_blank"
            rel="noopener noreferrer"
            className="block w-full bg-white"
            aria-label={`View ${TRILOGY_BUNDLE.title} on Gumroad`}
          >
            {failedImages['bundle'] ? (
              <div className="flex aspect-[16/9] w-full flex-col items-center justify-center border border-[#111111]/20 bg-[#ece7dd] px-6 py-16">
                <p className="font-editorial-sans text-sm font-extrabold tracking-[0.24em] uppercase">
                  {TRILOGY_BUNDLE.title}
                </p>
                <p className="mt-2 font-editorial-serif text-base italic text-[#555555]">
                  {TRILOGY_BUNDLE.subtitle}
                </p>
              </div>
            ) : (
              <img
                src={TRILOGY_BUNDLE.imageSrc}
                alt={TRILOGY_BUNDLE.imageAlt}
                referrerPolicy="no-referrer"
                onError={() => markFailed('bundle')}
                className="mx-auto block h-auto w-full"
              />
            )}
          </a>

          <h2 className="mt-[42px] font-editorial-sans text-[13px] font-extrabold tracking-[0.24em] text-[#111111] uppercase">
            {TRILOGY_BUNDLE.title} — {TRILOGY_BUNDLE.subtitle.toUpperCase()}
          </h2>

          <p className="mx-auto mt-4 max-w-[720px] font-editorial-serif text-[19px] leading-[1.6] text-[#444444]">
            {TRILOGY_BUNDLE.summary}
          </p>

          <div className="mt-7">
            <a
              href={TRILOGY_BUNDLE.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[44px] items-center gap-2 border border-[#111111] bg-[#111111] px-6 py-2.5 font-editorial-sans text-[11px] font-bold tracking-[0.2em] text-[#f4f1ea] uppercase transition-colors hover:bg-transparent hover:text-[#111111] whitespace-nowrap shrink-0"
            >
              Get the Complete Trilogy · {TRILOGY_BUNDLE.price}
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          </div>
        </section>

        {/* The Three Individual Books */}
        <section
          aria-label="Individual Books"
          className="mt-16 border-t border-[#111111] pt-14"
        >
          <div className="grid grid-cols-1 gap-12 md:grid-cols-3 md:gap-8">
            {BOOKS.map((book) => (
              <article
                key={book.id}
                className="flex flex-col text-left"
              >
                <a
                  href={book.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block w-full overflow-hidden bg-[#111111]"
                  aria-label={`View ${book.title} on Gumroad`}
                >
                  {failedImages[book.id] ? (
                    <div className="flex aspect-[16/9] w-full flex-col items-center justify-center border border-[#111111]/20 bg-[#ece7dd] p-4 text-center">
                      <p className="font-editorial-sans text-xs font-extrabold tracking-[0.2em] uppercase">
                        {book.title}
                      </p>
                      <p className="mt-1 font-editorial-serif text-xs italic text-[#555555]">
                        {book.editionLabel}
                      </p>
                    </div>
                  ) : (
                    <img
                      src={book.imageSrc}
                      alt={book.imageAlt}
                      referrerPolicy="no-referrer"
                      onError={() => markFailed(book.id)}
                      className="block h-auto w-full"
                    />
                  )}
                </a>

                <div className="mt-5 flex flex-1 flex-col">
                  <p className="font-editorial-sans text-[11px] font-bold tracking-[0.2em] text-[#555555] uppercase">
                    {book.bookNumber} · {book.editionLabel}
                  </p>
                  <h3 className="mt-2 font-editorial-serif text-[22px] font-normal text-[#111111]">
                    {book.title}
                  </h3>
                  <p className="mt-1 font-editorial-serif text-[14px] italic text-[#555555]">
                    {book.subtitle}
                  </p>
                  <div className="my-4 h-px w-full bg-[#111111]/15" />
                  <p className="font-editorial-serif text-[15px] leading-[1.65] text-[#444444]">
                    {book.summary}
                  </p>
                  <p className="mt-2 font-editorial-serif text-[14px] leading-[1.65] text-[#555555]">
                    {book.description}
                  </p>

                  <div className="mt-auto pt-6">
                    <a
                      href={book.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[42px] w-full items-center justify-center gap-2 border border-[#111111] px-4 py-2 font-editorial-sans text-[11px] font-bold tracking-[0.18em] text-[#111111] uppercase transition-colors hover:bg-[#111111] hover:text-[#f4f1ea] whitespace-nowrap shrink-0"
                    >
                      Get {book.bookNumber} · {book.price}
                      <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>

        <GmailSection />

        <footer className="mt-16 border-t border-[#111111] pt-[42px]">
          <div className="font-editorial-sans text-[13px] tracking-[0.12em] text-[#111111]">
            {SOCIAL_LINKS.map((link, idx) => (
              <span key={link.platform}>
                {idx > 0 && <span className="mx-3 text-[#555555]">|</span>}
                <span>{link.platform} </span>
                <a
                  href={link.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-bold text-[#111111] no-underline hover:underline hover:underline-offset-4"
                >
                  {link.handle}
                </a>
              </span>
            ))}
            <span className="mx-3 text-[#555555]">|</span>
            <a
              href="#mail"
              className="font-bold text-[#111111] no-underline hover:underline hover:underline-offset-4"
            >
              Email
            </a>
          </div>

          <div className="mt-[22px] font-editorial-serif italic text-[#555555]">
            Cape Town to the world. †
          </div>
        </footer>
      </main>
    </div>
  );
}
