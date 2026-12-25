import { createRoot } from "react-dom/client";
import Concept from "./Concepts";
const concept = new URLSearchParams(location.search).get("design");
createRoot(document.getElementById("root")).render(<Concept design={["A","B","C"].includes(concept)?concept:"A"}/>);
