import { expect, test } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";
import { Avatar } from "./index";

test("all room palette slots produce distinct faces", () => {
  const faces = Array.from({ length: 48 }, (_, i) => renderToStaticMarkup(<Avatar avatar={`face-${i}`} />));
  expect(new Set(faces).size).toBe(faces.length);
});
