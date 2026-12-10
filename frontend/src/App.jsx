/**
 * Orcapus — "Every Era" scroll film: Opening, Chapters I–VIII, footer.
 * One particle world behind the page (src/world), one scrubbed story on top
 * (src/story).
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
