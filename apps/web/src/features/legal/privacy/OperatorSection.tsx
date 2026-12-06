import { GAME_NAME } from "@fluency-arcade/core/config/game";

import { OPERATOR } from "@/config/site";

import { OperatorMail } from "./OperatorMail";

/** Who the data controller is and which law applies. */
export function OperatorSection() {
  return (
    <>
      <h2>Who runs {GAME_NAME}</h2>
      <p>
        {GAME_NAME} is run by {OPERATOR.name}, an individual based in the United
        Kingdom, who is the data controller for the personal data described
        here. Contact: <OperatorMail />. UK data protection law applies,
        including the UK GDPR.
      </p>
    </>
  );
}
