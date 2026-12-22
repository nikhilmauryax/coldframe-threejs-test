import React from 'react';
import {Composition} from 'remotion';
import {ThreeJsTest, THREE_JS_TEST} from './ThreeJsTest';

export const RemotionRoot: React.FC = () => {
  return <Composition {...THREE_JS_TEST} component={ThreeJsTest} />;
};
