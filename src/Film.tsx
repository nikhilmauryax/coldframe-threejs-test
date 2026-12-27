import React, {useCallback, useEffect, useLayoutEffect, useRef, useState} from 'react';
import {AbsoluteFill, cancelRender, continueRender, delayRender, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
// @ts-expect-error plain JavaScript module, shared with the local preview page
import {createFilm} from './film/film.js';

type FilmApi = {draw: (t: number) => void};

export const Film: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const canvas = useRef<HTMLCanvasElement>(null);
  const [film, setFilm] = useState<FilmApi | null>(null);
  const [handle] = useState(() => delayRender('Building the 3D film', {timeoutInMilliseconds: 110000}));
  const fail = useCallback((e: unknown) => cancelRender(e), []);
  useEffect(() => {
    const el = canvas.current!;
    el.addEventListener('webglcontextlost', () => fail(new Error('WebGL context lost, the frames would be wrong')));
    createFilm(el, staticFile('film/font.woff2')).then(setFilm).catch(fail);
  }, [fail]);
  useLayoutEffect(() => {
    if (!film) return;
    film.draw(frame / fps);
    continueRender(handle);
  }, [film, frame, fps, handle]);
  return (
    <AbsoluteFill style={{background: '#000'}}>
      <canvas ref={canvas} width={1920} height={1080} style={{width: 1920, height: 1080}} />
      <AbsoluteFill style={{background: 'radial-gradient(ellipse at center,transparent 58%,rgba(8,6,20,.42) 100%)'}} />
    </AbsoluteFill>
  );
};
