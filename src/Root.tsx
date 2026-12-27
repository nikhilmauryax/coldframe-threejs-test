import React from 'react';
import {Composition} from 'remotion';
import {Film} from './Film';
// @ts-expect-error plain JavaScript module
import {DURATION} from './film/parts.js';
import {ThreeJsTest, THREE_JS_TEST} from './ThreeJsTest';

export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="Film" component={Film} width={1920} height={1080} fps={25} durationInFrames={Math.round(DURATION * 25)} />
    <Composition {...THREE_JS_TEST} component={ThreeJsTest} />
  </>
);
