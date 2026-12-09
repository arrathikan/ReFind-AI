"use client";

import { LazyMotion, domAnimation, m, useReducedMotion } from "motion/react";
import Image from "next/image";

export function HeroArt() {
  const reduce = useReducedMotion();
  return (
    <LazyMotion features={domAnimation} strict>
      <m.div
        className="hero-art"
        initial={false}
        whileHover={reduce ? undefined : { y: -4 }}
        transition={{ duration: 0.2 }}
      >
        <Image
          src="/recovery-hero.webp"
          alt="Keys, an earbud case, and a wallet on a mint surface, with a search ring around the keys"
          fill
          sizes="(max-width: 780px) 94vw, (max-width: 1250px) 49vw, 620px"
          fetchPriority="high"
          loading="eager"
        />
      </m.div>
    </LazyMotion>
  );
}
