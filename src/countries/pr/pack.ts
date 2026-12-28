// 波多黎各國家包的進入點，只由 src/countries/packs.ts 動態 import；條目與 關島共用 ../ust/。
import { makeUstPack } from "../ust/makeUstPack";

export default makeUstPack("pr");
