import { Routes, Route } from "react-router-dom";

import Navbar from "./components/Navbar";
import ComplaintIntake from "./pages/ComplaintIntake";
import ComplaintList from "./pages/ComplaintList";
import ComplaintDetail from "./pages/ComplaintDetail";

export default function App() {
  return (
    <div className="app-shell">
      <Navbar />
      <main className="app-main">
        <Routes>
          <Route path="/" element={<ComplaintIntake />} />
          <Route path="/complaints" element={<ComplaintList />} />
          <Route path="/complaints/:id" element={<ComplaintDetail />} />
        </Routes>
      </main>
    </div>
  );
}
