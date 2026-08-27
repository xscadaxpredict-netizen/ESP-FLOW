
import { Sidebar } from './components/Sidebar';
import { Canvas } from './components/Canvas';
import { PropertiesPanel } from './components/PropertiesPanel';
import { Toolbar } from './components/Toolbar';

function App() {
  return (
    <div className="app-container">
      <Sidebar />
      <div className="canvas-wrapper">
        <Toolbar />
        <Canvas />
      </div>
      <PropertiesPanel />
    </div>
  );
}

export default App;
