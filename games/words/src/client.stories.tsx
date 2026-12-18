import { useState } from "react";
import { WordEntry } from "./client";

export default { title: "Words/Entry", component: WordEntry };

function Example({ recipient, previousWord }: { recipient?: string; previousWord?: string }) {
  const [submitted, setSubmitted] = useState(false);
  return submitted ? <p role="status">Слово принято</p> :
    <WordEntry recipient={recipient} previousWord={previousWord} changed={!!previousWord} onConfirm={() => setSubmitted(true)} />;
}

export const Named = { render: () => <Example recipient="Александра-Екатерина" /> };
export const Hidden = { render: () => <Example /> };

export const Reassigned = { render: () => <Example previousWord="Достопримечательность" /> };
