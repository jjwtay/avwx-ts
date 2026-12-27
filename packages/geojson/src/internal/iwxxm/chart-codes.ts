/** The codes of the significant weather forecast, as the abbreviations that charts and SIGMETs have. */

/** The phenomena, by the hazards of SIGMETs where those have them. */
export const PHENOMENA: Readonly<Record<string, string>> = {
  AIRFRAME_ICING: "ICE",
  DUSTSTORM: "DS",
  MOUNTAIN_WAVE: "MTW",
  RADIATION: "RDOACT CLD",
  SANDSTORM: "SS",
  THUNDERSTORM: "TS",
  TROPICAL_CYCLONE: "TC",
  TURBULENCE: "TURB",
  VOLCANIC_ASH: "VA",
};

/** `values` by their number, from 0. */
const numbered = (values: string): ReadonlyMap<string, string> =>
  new Map(values.split(",").map((value, index) => [String(index), value]));

/** The table 0 11 030 of BUFR. The first twelve are in clouds, in clear air, and either. */
export const TURBULENCE = numbered(
  "NEG,LGT,MOD,SEV,NEG,LGT,MOD,SEV,NEG,LGT,MOD,SEV,EXTM,EXTM,EXTM,LGT ISOL MOD,LGT OCNL MOD,LGT FRQ MOD,MOD ISOL SEV,MOD OCNL SEV,MOD FRQ SEV,SEV ISOL EXTM,SEV OCNL EXTM,SEV FRQ EXTM",
);

/** The table 0 20 041 of BUFR. Each is anywhere, in clouds, and in precipitation. */
export const ICING = numbered("NEG,LGT,LGT,LGT,MOD,MOD,MOD,SEV,SEV,SEV,TRC,TRC,TRC");

/** The table 0 20 008 of BUFR. It has no 5. */
export const CLOUD_DISTRIBUTION = numbered(
  "SKC,FEW,SCT,BKN,OVC,,SCT/BKN,BKN/OVC,ISOL,ISOL EMBD,OCNL,OCNL EMBD,FRQ,DENSE,LYR,OBSC,EMBD,FRQ EMBD",
);

/** The table 0 20 012 of BUFR, whose other codes are for observations. */
export const CLOUD_TYPE = numbered("CI,CC,CS,AC,AS,NS,SC,ST,CU,CB");
