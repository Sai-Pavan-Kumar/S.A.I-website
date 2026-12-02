import { useCallback, useRef, useState } from 'react';
import LogoMark from '../shared/LogoMark';
import { MARK } from '../brand';
import HeroNote from './HeroNote';
import useHeroMotion from './useHeroMotion';
import './hero.css';

export default function Hero() {
  const scope = useRef(null);
  const stage = useRef(null);
  useHeroMotion(scope, stage);
  // The ink only starts to live once the pen has lifted; wobbling while it writes reads as a glitch.
  const [written, setWritten] = useState(false);
  const markWritten = useCallback(() => setWritten(true), []);

  return (
    <header id="top" className="hero" ref={scope}>
      <div className="hero__stage" ref={stage}>
        <LogoMark className="hero__fallback" title={`SAI mark: ${MARK.circles.map((circle) => circle.name).join(', ')}`} />
      </div>
      <div className="hero__grab" aria-hidden="true" />

      <div className="hero__copy">
        <h1 className={written ? 'hero__title hand-boil' : 'hero__title'}>
          <span className="hero__line">
            <span className="hand">
              Don<span className="hero__tuck">'</span>t worry.
            </span>
          </span>
          <HeroNote onWritten={markWritten} />
        </h1>
        <div className="hero__after">
          <p className="hero__lead">I&rsquo;m SAI, your tech senior. I&rsquo;ll take you from confused to interview-ready.</p>
        </div>
      </div>
    </header>
  );
}
