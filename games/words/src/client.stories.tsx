import { useState } from "react";
import { WordEntry } from "./client";

export default { title: "Words/Entry", component: WordEntry };

function Example({ recipient }: { recipient?: string }) {
  const [submitted, setSubmitted] = useState(false);
  return submitted ? <p role="status">Слово принято</p> :
    <WordEntry recipient={recipient} onConfirm={() => setSubmitted(true)} />;
}

export const Named = { render: () => <Example recipient="Александра-Екатерина" /> };
export const Hidden = { render: () => <Example /> };
