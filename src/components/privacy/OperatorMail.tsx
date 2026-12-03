import { OPERATOR } from "@/config/site";

/** The operator's email as a mail link: the policy's one contact point. */
export function OperatorMail() {
  return <a href={`mailto:${OPERATOR.email}`}>{OPERATOR.email}</a>;
}
