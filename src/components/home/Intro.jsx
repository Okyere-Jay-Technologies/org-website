import Image from "next/image";
import Button from "@/components/ui/Button";
import Reveal from "@/components/ui/Reveal";
import { image } from "@/data/images";

export default function Intro() {
  const picture = image("/images/company/data-center.webp");

  return (
    <section className="ojt-section ojt-intro" aria-labelledby="intro-title">
      <div className="ojt-container ojt-intro__grid">
        <Reveal className="ojt-intro__copy">
          <p className="ojt-eyebrow">Who we are</p>
          <h2 id="intro-title" className="ojt-intro__title">
            We build the backbone of modern digital business.
          </h2>
          <p>
            OKYERE JAY TECHNOLOGIES is a technology solutions and consulting company. We work with enterprises,
            startups and public institutions to design, build and integrate the systems they depend on, from
            physical infrastructure and connected devices to intelligent software.
          </p>
          <p>
            We start with the problem, not the technology. Then we bring the engineering, security and delivery
            discipline needed to make the solution work in the real world, and keep working.
          </p>
          <Button href="/about" variant="ghost">
            More about us
          </Button>
        </Reveal>
        <Reveal className="ojt-intro__media" delay={120}>
          <Image
            src={picture.src}
            width={picture.width}
            height={picture.height}
            alt={picture.alt}
            sizes="(min-width: 1100px) 520px, 100vw"
          />
        </Reveal>
      </div>
    </section>
  );
}
