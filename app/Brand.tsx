import Image from "next/image";
import five from "../public/edition-five-3d.webp";
import o from "../public/edition-o-3d.webp";
import pradhvaLogo from "../public/pradhva-logo.png";
import { titleBalls } from "./data/visuals";

function AnimatedBallDot() {
  return (
    <>
      <span className="sr-only">.</span>
      <span className="animated-ball-dot" aria-hidden="true">
        {titleBalls.map((ball) => (
          <Image
            key={ball}
            src={`/sport-images/${ball}`}
            alt=""
            width={32}
            height={32}
            className="animated-ball"
          />
        ))}
      </span>
    </>
  );
}

/** The logo and wordmark, used inside a link with the `brand` class. */
export default function Brand({ admin = false }: { admin?: boolean }) {
  return (
    <>
      <span className="brand-mark">
        <Image src={pradhvaLogo} alt="" width={52} height={52} />
      </span>
      <span className="brand-name">
        PRADHVA{" "}
        <b>
          {admin ? (
            <span className="brand-edition-digit">ADMIN</span>
          ) : (
            <><Image className="edition-3d" src={five} alt="5" sizes="32px" loading="eager" /><AnimatedBallDot /><Image className="edition-3d" src={o} alt="O" sizes="32px" loading="eager" /></>
          )}
        </b>
      </span>
    </>
  );
}
