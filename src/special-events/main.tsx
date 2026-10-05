import "maplibre-gl/dist/maplibre-gl.css";
import "../styles/tokens.css";
import "./scenario.css";
import { createRoot } from "react-dom/client";
import { ScenarioApp } from "./ScenarioApp";

const root = document.getElementById("root");
if (!root) throw new Error("special events root is missing");
createRoot(root).render(<ScenarioApp />);
