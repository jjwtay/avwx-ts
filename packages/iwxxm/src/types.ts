/** The types of @avwx-ts/iwxxm that the schemas do not have. */
import type {
  AIRMET,
  METAR,
  QuantitativeVolcanicAshConcentrationInformation,
  SIGMET,
  SPECI,
  SpaceWeatherAdvisory,
  TAF,
  TropicalCycloneAdvisory,
  TropicalCycloneSIGMET,
  VolcanicAshAdvisory,
  VolcanicAshSIGMET,
  VolcanoObservatoryNoticeForAviation,
  WAFSSignificantWeatherForecast,
} from "./generated/iwxxm.js";

/** Any report of IWXXM. Its `kind` is the name of its element. */
export type IwxxmReport =
  | AIRMET
  | METAR
  | QuantitativeVolcanicAshConcentrationInformation
  | SIGMET
  | SPECI
  | SpaceWeatherAdvisory
  | TAF
  | TropicalCycloneAdvisory
  | TropicalCycloneSIGMET
  | VolcanicAshAdvisory
  | VolcanicAshSIGMET
  | VolcanoObservatoryNoticeForAviation
  | WAFSSignificantWeatherForecast;

/** The reports of a document: those of a bulletin, or a report that is on its own. */
export interface IwxxmDocument {
  /** The file name of the bulletin, when the document is one and has it. */
  readonly bulletinIdentifier?: string;
  /**
   * The reports, in the order of the document. `rawText` is the text that a report was made from. IWXXM
   * has no element for it: it is only there when the document has it in a comment, as the Aviation
   * Weather Center writes it.
   */
  readonly reports: readonly (IwxxmReport & { readonly rawText?: string })[];
}
