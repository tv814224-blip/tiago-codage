import {json,getSession} from "./_shared.js";
export default async event => {
  const session=getSession(event);
  return json(200,{user:session?.user||null});
};
