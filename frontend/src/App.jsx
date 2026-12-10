/**
 * Orcapus — "Every Era" scroll film (prototype: Opening + Chapter I).
 * One particle world behind the page (src/world), one scrubbed story on top
 * (src/story). The earlier static sections stay in src/components until every
 * chapter is built.
 */

import React from 'react';
import Header from './components/Header';
import World from './world/World';
import Story from './story/Story';

function App() {
  return (
    <>
      <World />
      <Header />
      <main>
        <Story />
      </main>
    </>
  );
}

export default App;
