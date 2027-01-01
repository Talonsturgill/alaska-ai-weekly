import React from 'react';
import {Ep0729, ep0729Schema} from './Ep0729';
import { Composition } from 'remotion';
import {TariffLook} from './TariffLook';
import { Episode, episodeSchema } from './Episode';
import { Standoff } from './Standoff';
import { FaunaShowcase } from './FaunaShowcase';
import { CraftShowcase } from './CraftShowcase';
import { TwentyFiveD, BorealFlat } from './TwentyFiveD';
import { Nenana3D } from './Nenana3D';
import { BiomeShowcase } from './BiomeShowcase';
import { BiomeShowcase2 } from './BiomeShowcase2';
import { BiomeShowcase3 } from './BiomeShowcase3';
import { PropsShowcase } from './PropsShowcase';
import { FaunaShowcase2 } from './FaunaShowcase2';
import { FaunaShowcase3 } from './FaunaShowcase3';
import { FaunaShowcase4 } from './FaunaShowcase4';
import { FaunaShowcase5 } from './FaunaShowcase5';
import { FishShowcase } from './FishShowcase';
import { CityShowcase } from './CityShowcase';
import { StationLook } from './StationLook';
import { MaterialShowcase } from './MaterialShowcase';
import { z } from 'zod';
import { UnderIceLook } from './UnderIceLook';
import { GateLook } from './GateLook';
import { BenchLook } from './BenchLook';
import { Ep0730, ep0730Schema } from './Ep0730';
import { Ep0731, ep0731Schema } from './Ep0731';
import { Ep0802, ep0802Schema } from './Ep0802';
import { Ep0803, ep0803Schema } from './Ep0803';
import { Ep0805, ep0805Schema } from './Ep0805';
import { Ep0806, ep0806Schema } from './Ep0806';
import { Ep0807, ep0807Schema } from './Ep0807';
import { Ep0808, ep0808Schema } from './Ep0808';
import { Ep0809, ep0809Schema } from './Ep0809';
import { Ep0812, ep0812Schema } from './Ep0812';
import { Ep0813, ep0813Schema } from './Ep0813';
import { Ep0830, ep0830Schema } from './Ep0830';
import { Ep0901, ep0901Schema } from './Ep0901';
import { Ep0902, ep0902Schema } from './Ep0902';
import {Ep0903, ep0903Schema} from './Ep0903';
import {Ep0906, ep0906Schema} from './Ep0906';
import {Ep0910, ep0910Schema} from './Ep0910';
import {Ep0911, ep0911Schema} from './Ep0911';
import {Ep0912, ep0912Schema} from './Ep0912';
import {Ep0913, ep0913Schema} from './Ep0913';
import {Ep0914, ep0914Schema} from './Ep0914';
import {Ep0919, ep0919Schema} from './Ep0919';
import {Ep0923, ep0923Schema} from './Ep0923';
import {Ep0930, ep0930Schema} from './Ep0930';
import {Ep1002, ep1002Schema} from './Ep1002';
import {Ep1003, ep1003Schema} from './Ep1003';
import {Ep1005, ep1005Schema} from './Ep1005';
import {Ep1006, ep1006Schema} from './Ep1006';
import {Ep1007, ep1007Schema} from './Ep1007';
import {Ep1008, ep1008Schema} from './Ep1008';
import {Ep1009, ep1009Schema} from './Ep1009';
import {Ep1010, ep1010Schema} from './Ep1010';
import {GrocerLook} from './GrocerLook';
import {Ep1011, ep1011Schema} from './Ep1011';
import {Ep1015, ep1015Schema} from './Ep1015';
import {Ep1016, ep1016Schema} from './Ep1016';
import {Ep1017, ep1017Schema} from './Ep1017';
import {Ep1018, ep1018Schema} from './Ep1018';
import {Ep1020, ep1020Schema} from './Ep1020';
import {CalfLook} from './CalfLook';
import {SealLook} from './SealLook';
import {ProspectLook} from './ProspectLook';
import {Ep1021, ep1021Schema} from './Ep1021';
import {Ep1022, ep1022Schema} from './Ep1022';
import {Ep1023, ep1023Schema} from './Ep1023';
import {Ep1024, ep1024Schema} from './Ep1024';
import {Ep1025, ep1025Schema} from './Ep1025';
import {Ep1026, ep1026Schema} from './Ep1026';
import {Ep1028, ep1028Schema} from './Ep1028';
import {Ep1029, ep1029Schema} from './Ep1029';
import {Ep1031, ep1031Schema} from './Ep1031';
import {Ep1101, ep1101Schema} from './Ep1101';
import {Ep1102, ep1102Schema} from './Ep1102';
import {Ep1107, ep1107Schema} from './Ep1107';
import {Ep1104, ep1104Schema} from './Ep1104';
import {Ep1105, ep1105Schema} from './Ep1105';
import {Ep1106, ep1106Schema} from './Ep1106';
import {Ep1108, ep1108Schema} from './Ep1108';
import {Ep1109, ep1109Schema} from './Ep1109';
import {Ep1110, ep1110Schema} from './Ep1110';
import {Ep1111, ep1111Schema} from './Ep1111';
import {Ep1112, ep1112Schema} from './Ep1112';
import {Ep1113, ep1113Schema} from './Ep1113';
import {Ep1114, ep1114Schema} from './Ep1114';
import {Ep1115, ep1115Schema} from './Ep1115';
import {Ep1116, ep1116Schema} from './Ep1116';
import {Ep1118, ep1118Schema} from './Ep1118';
import {Ep1119, ep1119Schema} from './Ep1119';
import {Ep1121, ep1121Schema} from './Ep1121';
import {Ep1122, ep1122Schema} from './Ep1122';
import {Ep1123, ep1123Schema} from './Ep1123';
import {Ep1124, ep1124Schema} from './Ep1124';
import {Ep1125, ep1125Schema} from './Ep1125';
import {Ep1126, ep1126Schema} from './Ep1126';
import {Ep1127, ep1127Schema} from './Ep1127';
import {Ep1128, ep1128Schema} from './Ep1128';
import {Ep1129, ep1129Schema} from './Ep1129';
import {Ep1130, ep1130Schema} from './Ep1130';
import {Ep1201, ep1201Schema} from './Ep1201';
import {Ep1202, ep1202Schema} from './Ep1202';
import {Ep1203, ep1203Schema} from './Ep1203';
import {Ep1204, ep1204Schema} from './Ep1204';
import {Ep1205, ep1205Schema} from './Ep1205';
import {Ep1206, ep1206Schema} from './Ep1206';
import {Ep1207, ep1207Schema} from './Ep1207';
import {Ep1208, ep1208Schema} from './Ep1208';
import {Ep1209, ep1209Schema} from './Ep1209';
import {Ep1211, ep1211Schema} from './Ep1211';
import {Ep1212, ep1212Schema} from './Ep1212';
import {Ep1216, ep1216Schema} from './Ep1216';
import {Ep1217, ep1217Schema} from './Ep1217';
import {Ep1218, ep1218Schema} from './Ep1218';
import {Ep1223, ep1223Schema} from './Ep1223';
import {Ep1224, ep1224Schema} from './Ep1224';
import {Ep1225, ep1225Schema} from './Ep1225';
import {Ep1226, ep1226Schema} from './Ep1226';
import {Ep1227, ep1227Schema} from './Ep1227';
import {Ep1228, ep1228Schema} from './Ep1228';
import {Ep1229, ep1229Schema} from './Ep1229';
import {Ep1230, ep1230Schema} from './Ep1230';
import {Ep1231, ep1231Schema} from './Ep1231';
import {Ep1222, ep1222Schema} from './Ep1222';
import {ResearchAssetLook0912} from './ResearchAssetLook0912';
import {FlightCrateLook} from './FlightCrateLook';
import { EvidenceLook } from './EvidenceLook';
import {RigLook, RigHoldLook, RigLightLook} from './RigLook';
import {HeldPropLook} from './HeldPropLook';
import {HeldTravelLook} from './HeldTravelLook';
import {TabbyLook} from './TabbyLook';
import {VoyagerLook} from './VoyagerLook';
import {SeabirdLook} from './SeabirdLook';
import {SafeMarkLook} from './SafeMarkLook';
import {SafeMarkActLook} from './SafeMarkActLook';
import {LegalPadLook} from './LegalPadLook';
import {TopFigureLook} from './TopFigureLook';
import {FolderLook} from './FolderLook';
import {DialGaugeLook} from './DialGaugeLook';
import {MouseHandLook} from './MouseHandLook';
import {FigureActLook} from './FigureActLook';
import {HandScaleLook} from './HandScaleLook';
import {GripLook} from './GripLook';
import {ThumbLook} from './ThumbLook';
import {ScaleLook} from './ScaleLook';
import {CrabWalkLook} from './CrabWalkLook';
import {FigureLook} from './FigureLook';
import {ForestLook} from './ForestLook';
import {TimerLook} from './TimerLook';
import {CreditsLook} from './CreditsLook';
import {PlateSeqLook} from './PlateSeqLook';
import {MooseLook} from './MooseLook';
import {SuitLook} from './SuitLook';
import {AkGeoLook} from './AkGeoLook';
import {CanopyLook} from './CanopyLook';
import {GavelLook} from './GavelLook';
import {OperatorLook} from './OperatorLook';
import {MirrorLook} from './MirrorLook';
import {EyeLook} from './EyeLook';

const standoffSchema = z.object({
  yesCount: z.number(),
  noLabel: z.string(),
});

// 1080x1920 (9:16), 30fps. "Dispatch" = the full episode timeline (6 scenes wired
// to the VO line anchors, captions overlaid). "Standoff" kept for look-dev.
// 2026-07-18: retimed to the Gemini-narrated VO (out/dispatch/vo_lines.json,
// 67.52s = 2026 frames @ 30fps incl. tail; switched off the cloned voice per
// owner). DEFAULT_BOUNDS below is the fallback; episode_props.json (from
// scripts/build_scenes.py) carries the authoritative per-run scene timing.
export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition id="TariffLook" component={TariffLook} durationInFrames={90} fps={30} width={1080} height={1920}/>
      {/* the cast rig against a brass prop, and a dead-held point for scripts/rig_life_check.py; frames are global film frames */}
      <Composition id="RigLook" component={RigLook} durationInFrames={3900} fps={30} width={1080} height={1920}/>
      <Composition id="RigHoldLook" component={RigHoldLook} durationInFrames={3900} fps={30} width={1080} height={1920}/>
      <Composition id="RigLightLook" component={RigLightLook} durationInFrames={120} fps={30} width={1080} height={1920}/>
      <Composition id="HeldPropLook" component={HeldPropLook} durationInFrames={600} fps={30} width={1080} height={1920}/>
      <Composition id="TabbyLook" component={TabbyLook} durationInFrames={90} fps={30} width={1080} height={1920}/>
      <Composition id="VoyagerLook" component={VoyagerLook} durationInFrames={90} fps={30} width={1080} height={1920}/>
      <Composition id="SeabirdLook" component={SeabirdLook} durationInFrames={90} fps={30} width={1080} height={1920}/>
      <Composition id="SafeMarkLook" component={SafeMarkLook} durationInFrames={90} fps={30} width={1080} height={1920}/>
      <Composition id="SafeMarkActLook" component={SafeMarkActLook} durationInFrames={150} fps={30} width={1080} height={1920}/>
      <Composition id="LegalPadLook" component={LegalPadLook} durationInFrames={150} fps={30} width={1080} height={1920}/>
      <Composition id="TopFigureLook" component={TopFigureLook} durationInFrames={150} fps={30} width={1080} height={1920}/>
      <Composition id="FolderLook" component={FolderLook} durationInFrames={150} fps={30} width={1080} height={1920}/>
      <Composition id="DialGaugeLook" component={DialGaugeLook} durationInFrames={150} fps={30} width={1080} height={1920}/>
      <Composition id="MouseHandLook" component={MouseHandLook} durationInFrames={150} fps={30} width={1080} height={1920}/>
      <Composition id="FigureActLook" component={FigureActLook} durationInFrames={150} fps={30} width={1080} height={1920}/>
      <Composition id="HandScaleLook" component={HandScaleLook} durationInFrames={150} fps={30} width={1080} height={1920}/>
      <Composition id="GripLook" component={GripLook} durationInFrames={90} fps={30} width={1080} height={1920}/>
      <Composition id="ThumbLook" component={ThumbLook} durationInFrames={90} fps={30} width={1080} height={1920}/>
      <Composition id="ScaleLook" component={ScaleLook} durationInFrames={90} fps={30} width={1080} height={1920}/>
      <Composition id="CrabWalkLook" component={CrabWalkLook} durationInFrames={120} fps={30} width={1080} height={1920}/>
      <Composition id="HeldTravelLook" component={HeldTravelLook} durationInFrames={240} fps={30} width={1080} height={1920} defaultProps={{mode: 'sweep' as const}}/>
      <Composition id="FigureLook" component={FigureLook} durationInFrames={240} fps={30} width={1080} height={1920} defaultProps={{mode: 'rig' as const}}/>
      <Composition id="TimerLook" component={TimerLook} durationInFrames={60} fps={30} width={1080} height={1920}/>
      <Composition id="PlateSeqLook" component={PlateSeqLook} durationInFrames={72} fps={30} width={1080} height={1920} defaultProps={{mode: 'seq' as const}}/>
      <Composition id="CreditsLook" component={CreditsLook} durationInFrames={369} fps={30} width={1080} height={1920} defaultProps={{mode: 'live' as const}}/>
      <Composition id="ForestLook" component={ForestLook} durationInFrames={240} fps={30} width={1080} height={1920} defaultProps={{mode: 'rig' as const}}/>
      <Composition id="MooseLook" component={MooseLook} durationInFrames={120} fps={30} width={1080} height={1920} defaultProps={{mode: 'walk' as const}}/>
      <Composition id="SuitLook" component={SuitLook} durationInFrames={90} fps={30} width={1080} height={1920}/>
      <Composition id="AkGeoLook" component={AkGeoLook} durationInFrames={30} fps={30} width={1080} height={1920}/>
      <Composition id="CanopyLook" component={CanopyLook} durationInFrames={120} fps={30} width={1080} height={1920}/>
      <Composition id="GavelLook" component={GavelLook} durationInFrames={120} fps={30} width={1080} height={1920}/>
      <Composition id="OperatorLook" component={OperatorLook} durationInFrames={90} fps={30} width={1080} height={1920}/>
      <Composition id="MirrorLook" component={MirrorLook} durationInFrames={60} fps={30} width={1080} height={1920}/>
      <Composition id="EyeLook" component={EyeLook} durationInFrames={600} fps={30} width={1080} height={1920}/>
      <Composition id="FlightCrateLook" component={FlightCrateLook} durationInFrames={90} fps={30} width={1080} height={1920}/>
      <Composition id="ResearchAssetLook0912" component={ResearchAssetLook0912} durationInFrames={90} fps={30} width={1080} height={1920}/>
      <Composition id="Dispatch0912"
        component={Ep0912} durationInFrames={3900}
        fps={30} width={1080} height={1920} schema={ep0912Schema} defaultProps={{captions:[]}}
        calculateMetadata={({props})=>({durationInFrames:(props as {total?:number}).total??3900})}/>
      <Composition id="Dispatch1009"
        component={Ep1009} durationInFrames={3900}
        fps={30} width={1080} height={1920} schema={ep1009Schema} defaultProps={{captions: []}}
        calculateMetadata={({props})=>({durationInFrames:(props as {total?:number}).total??3900})}/>
      <Composition id="GrocerLook" component={GrocerLook} durationInFrames={240} fps={30} width={1080} height={1920}/>
      <Composition id="CalfLook" component={CalfLook} durationInFrames={240} fps={30} width={1080} height={1920}/>
      <Composition id="SealLook" component={SealLook} durationInFrames={180} fps={30} width={1080} height={1920}/>
      <Composition id="ProspectLook" component={ProspectLook} durationInFrames={420} fps={30} width={1080} height={1920}/>
      <Composition id="Dispatch1105"
        component={Ep1105} durationInFrames={4200}
        fps={30} width={1080} height={1920} schema={ep1105Schema} defaultProps={{captions: []}}
        calculateMetadata={({props})=>({durationInFrames:(props as {total?:number}).total??4200})}/>
      <Composition id="Dispatch1107"
        component={Ep1107} durationInFrames={4200}
        fps={30} width={1080} height={1920} schema={ep1107Schema} defaultProps={{captions: []}}
        calculateMetadata={({props})=>({durationInFrames:(props as {total?:number}).total??4200})}/>
      <Composition id="Dispatch1108"
        component={Ep1108} durationInFrames={4200}
        fps={30} width={1080} height={1920} schema={ep1108Schema} defaultProps={{captions: []}}
        calculateMetadata={({props})=>({durationInFrames:(props as {total?:number}).total??4200})}/>
      <Composition id="Dispatch1104"
        component={Ep1104} durationInFrames={4200}
        fps={30} width={1080} height={1920} schema={ep1104Schema} defaultProps={{captions: []}}
        calculateMetadata={({props})=>({durationInFrames:(props as {total?:number}).total??4200})}/>
      <Composition id="Dispatch1113"
        component={Ep1113} durationInFrames={4200}
        fps={30} width={1080} height={1920} schema={ep1113Schema} defaultProps={{captions: []}}
        calculateMetadata={({props})=>({durationInFrames:(props as {total?:number}).total??4200})}/>
      <Composition id="Dispatch1128"
        component={Ep1128} durationInFrames={4200}
        fps={30} width={1080} height={1920} schema={ep1128Schema} defaultProps={{captions: []}}
        calculateMetadata={({props})=>({durationInFrames:(props as {total?:number}).total??4200})}/>
      <Composition id="Dispatch1201"
        component={Ep1201} durationInFrames={4020}
        fps={30} width={1080} height={1920} schema={ep1201Schema} defaultProps={{captions: []}}
        calculateMetadata={({props})=>({durationInFrames:(props as {total?:number}).total??4020})}/>
      <Composition id="Dispatch1203"
        component={Ep1203} durationInFrames={2090}
        fps={30} width={1080} height={1920} schema={ep1203Schema} defaultProps={{captions: []}}
        calculateMetadata={({props})=>({durationInFrames:(props as {total?:number}).total??2090})}/>
      <Composition id="Dispatch1207"
        component={Ep1207} durationInFrames={2090}
        fps={30} width={1080} height={1920} schema={ep1207Schema} defaultProps={{captions: []}}
        calculateMetadata={({props})=>({durationInFrames:(props as {total?:number}).total??2090})}/>
      <Composition id="Dispatch1209"
        component={Ep1209} durationInFrames={1700}
        fps={30} width={1080} height={1920} schema={ep1209Schema} defaultProps={{captions: []}}
        calculateMetadata={({props})=>({durationInFrames:(props as {total?:number}).total??1700})}/>
      <Composition id="Dispatch1211"
        component={Ep1211} durationInFrames={1700}
        fps={30} width={1080} height={1920} schema={ep1211Schema} defaultProps={{captions: []}}
        calculateMetadata={({props})=>({durationInFrames:(props as {total?:number}).total??1700})}/>
      <Composition id="Dispatch1216"
        component={Ep1216} durationInFrames={1700}
        fps={30} width={1080} height={1920} schema={ep1216Schema} defaultProps={{captions: []}}
        calculateMetadata={({props})=>({durationInFrames:(props as {total?:number}).total??1700})}/>
      <Composition id="Dispatch1217"
        component={Ep1217} durationInFrames={1700}
        fps={30} width={1080} height={1920} schema={ep1217Schema} defaultProps={{captions: []}}
        calculateMetadata={({props})=>({durationInFrames:(props as {total?:number}).total??1700})}/>
      <Composition id="Dispatch1222"
        component={Ep1222} durationInFrames={1700}
        fps={30} width={1080} height={1920} schema={ep1222Schema} defaultProps={{captions: []}}
        calculateMetadata={({props})=>({durationInFrames:(props as {total?:number}).total??1700})}/>
      <Composition id="Dispatch1226"
        component={Ep1226} durationInFrames={1750}
        fps={30} width={1080} height={1920} schema={ep1226Schema} defaultProps={{captions: []}}
      />
      <Composition id="Dispatch1231"
        component={Ep1231} durationInFrames={1727}
        fps={30} width={1080} height={1920} schema={ep1231Schema} defaultProps={{captions: []}}
        calculateMetadata={({props})=>({durationInFrames:(props as {total?:number}).total??1727})}/>
      <Composition id="Dispatch1230"
        component={Ep1230} durationInFrames={1386}
        fps={30} width={1080} height={1920} schema={ep1230Schema} defaultProps={{captions: []}}
        calculateMetadata={({props})=>({durationInFrames:(props as {total?:number}).total??1386})}/>
      <Composition id="Dispatch1229"
        component={Ep1229} durationInFrames={1706}
        fps={30} width={1080} height={1920} schema={ep1229Schema} defaultProps={{captions: []}}
        calculateMetadata={({props})=>({durationInFrames:(props as {total?:number}).total??1706})}/>
      <Composition id="Dispatch1228"
        component={Ep1228} durationInFrames={1452}
        fps={30} width={1080} height={1920} schema={ep1228Schema} defaultProps={{captions: []}}
        calculateMetadata={({props})=>({durationInFrames:(props as {total?:number}).total??1452})}/>
      <Composition id="Dispatch1227"
        component={Ep1227} durationInFrames={1749}
        fps={30} width={1080} height={1920} schema={ep1227Schema} defaultProps={{captions: []}}
      />
      <Composition id="Dispatch1225"
        component={Ep1225} durationInFrames={1700}
        fps={30} width={1080} height={1920} schema={ep1225Schema} defaultProps={{captions: []}}
        calculateMetadata={({props})=>({durationInFrames:(props as {total?:number}).total??1700})}/>
      <Composition id="Dispatch1224"
        component={Ep1224} durationInFrames={1700}
        fps={30} width={1080} height={1920} schema={ep1224Schema} defaultProps={{captions: []}}
        calculateMetadata={({props})=>({durationInFrames:(props as {total?:number}).total??1700})}/>
      <Composition id="Dispatch1223"
        component={Ep1223} durationInFrames={1700}
        fps={30} width={1080} height={1920} schema={ep1223Schema} defaultProps={{captions: []}}
        calculateMetadata={({props})=>({durationInFrames:(props as {total?:number}).total??1700})}/>
      <Composition id="Dispatch1218"
        component={Ep1218} durationInFrames={1700}
        fps={30} width={1080} height={1920} schema={ep1218Schema} defaultProps={{captions: []}}
        calculateMetadata={({props})=>({durationInFrames:(props as {total?:number}).total??1700})}/>
      <Composition id="Dispatch1212"
        component={Ep1212} durationInFrames={1700}
        fps={30} width={1080} height={1920} schema={ep1212Schema} defaultProps={{captions: []}}
        calculateMetadata={({props})=>({durationInFrames:(props as {total?:number}).total??1700})}/>
      <Composition id="Dispatch1208"
        component={Ep1208} durationInFrames={1661}
        fps={30} width={1080} height={1920} schema={ep1208Schema} defaultProps={{captions: []}}
        calculateMetadata={({props})=>({durationInFrames:(props as {total?:number}).total??2090})}/>
      <Composition id="Dispatch1206"
        component={Ep1206} durationInFrames={2090}
        fps={30} width={1080} height={1920} schema={ep1206Schema} defaultProps={{captions: []}}
        calculateMetadata={({props})=>({durationInFrames:(props as {total?:number}).total??2090})}/>
      <Composition id="Dispatch1205"
        component={Ep1205} durationInFrames={2090}
        fps={30} width={1080} height={1920} schema={ep1205Schema} defaultProps={{captions: []}}
        calculateMetadata={({props})=>({durationInFrames:(props as {total?:number}).total??2090})}/>
      <Composition id="Dispatch1204"
        component={Ep1204} durationInFrames={2090}
        fps={30} width={1080} height={1920} schema={ep1204Schema} defaultProps={{captions: []}}
        calculateMetadata={({props})=>({durationInFrames:(props as {total?:number}).total??2090})}/>
      <Composition id="Dispatch1202"
        component={Ep1202} durationInFrames={4020}
        fps={30} width={1080} height={1920} schema={ep1202Schema} defaultProps={{captions: []}}
        calculateMetadata={({props})=>({durationInFrames:(props as {total?:number}).total??4020})}/>
      <Composition id="Dispatch1130"
        component={Ep1130} durationInFrames={3820}
        fps={30} width={1080} height={1920} schema={ep1130Schema} defaultProps={{captions: []}}
        calculateMetadata={({props})=>({durationInFrames:(props as {total?:number}).total??3820})}/>
      <Composition id="Dispatch1129"
        component={Ep1129} durationInFrames={4020}
        fps={30} width={1080} height={1920} schema={ep1129Schema} defaultProps={{captions: []}}
        calculateMetadata={({props})=>({durationInFrames:(props as {total?:number}).total??4020})}/>
      <Composition id="Dispatch1127"
        component={Ep1127} durationInFrames={4200}
        fps={30} width={1080} height={1920} schema={ep1127Schema} defaultProps={{captions: []}}
        calculateMetadata={({props})=>({durationInFrames:(props as {total?:number}).total??4200})}/>
      <Composition id="Dispatch1126"
        component={Ep1126} durationInFrames={4200}
        fps={30} width={1080} height={1920} schema={ep1126Schema} defaultProps={{captions: []}}
        calculateMetadata={({props})=>({durationInFrames:(props as {total?:number}).total??4200})}/>
      <Composition id="Dispatch1125"
        component={Ep1125} durationInFrames={4200}
        fps={30} width={1080} height={1920} schema={ep1125Schema} defaultProps={{captions: []}}
        calculateMetadata={({props})=>({durationInFrames:(props as {total?:number}).total??4200})}/>
      <Composition id="Dispatch1124"
        component={Ep1124} durationInFrames={4200}
        fps={30} width={1080} height={1920} schema={ep1124Schema} defaultProps={{captions: []}}
        calculateMetadata={({props})=>({durationInFrames:(props as {total?:number}).total??4200})}/>
      <Composition id="Dispatch1123"
        component={Ep1123} durationInFrames={4200}
        fps={30} width={1080} height={1920} schema={ep1123Schema} defaultProps={{captions: []}}
        calculateMetadata={({props})=>({durationInFrames:(props as {total?:number}).total??4200})}/>
      <Composition id="Dispatch1122"
        component={Ep1122} durationInFrames={4200}
        fps={30} width={1080} height={1920} schema={ep1122Schema} defaultProps={{captions: []}}
        calculateMetadata={({props})=>({durationInFrames:(props as {total?:number}).total??4200})}/>
      <Composition id="Dispatch1121"
        component={Ep1121} durationInFrames={4200}
        fps={30} width={1080} height={1920} schema={ep1121Schema} defaultProps={{captions: []}}
        calculateMetadata={({props})=>({durationInFrames:(props as {total?:number}).total??4200})}/>
      <Composition id="Dispatch1119"
        component={Ep1119} durationInFrames={4200}
        fps={30} width={1080} height={1920} schema={ep1119Schema} defaultProps={{captions: []}}
        calculateMetadata={({props})=>({durationInFrames:(props as {total?:number}).total??4200})}/>
      <Composition id="Dispatch1118"
        component={Ep1118} durationInFrames={4200}
        fps={30} width={1080} height={1920} schema={ep1118Schema} defaultProps={{captions: []}}
        calculateMetadata={({props})=>({durationInFrames:(props as {total?:number}).total??4200})}/>
      <Composition id="Dispatch1116"
        component={Ep1116} durationInFrames={4200}
        fps={30} width={1080} height={1920} schema={ep1116Schema} defaultProps={{captions: []}}
        calculateMetadata={({props})=>({durationInFrames:(props as {total?:number}).total??4200})}/>
      <Composition id="Dispatch1115"
        component={Ep1115} durationInFrames={4200}
        fps={30} width={1080} height={1920} schema={ep1115Schema} defaultProps={{captions: []}}
        calculateMetadata={({props})=>({durationInFrames:(props as {total?:number}).total??4200})}/>
      <Composition id="Dispatch1114"
        component={Ep1114} durationInFrames={4200}
        fps={30} width={1080} height={1920} schema={ep1114Schema} defaultProps={{captions: []}}
        calculateMetadata={({props})=>({durationInFrames:(props as {total?:number}).total??4200})}/>
      <Composition id="Dispatch1112"
        component={Ep1112} durationInFrames={4200}
        fps={30} width={1080} height={1920} schema={ep1112Schema} defaultProps={{captions: []}}
        calculateMetadata={({props})=>({durationInFrames:(props as {total?:number}).total??4200})}/>
      <Composition id="Dispatch1111"
        component={Ep1111} durationInFrames={4302}
        fps={30} width={1080} height={1920} schema={ep1111Schema} defaultProps={{captions: []}}
        calculateMetadata={({props})=>({durationInFrames:(props as {total?:number}).total??4302})}/>
      <Composition id="Dispatch1110"
        component={Ep1110} durationInFrames={4200}
        fps={30} width={1080} height={1920} schema={ep1110Schema} defaultProps={{captions: []}}
        calculateMetadata={({props})=>({durationInFrames:(props as {total?:number}).total??4200})}/>
      <Composition id="Dispatch1109"
        component={Ep1109} durationInFrames={4200}
        fps={30} width={1080} height={1920} schema={ep1109Schema} defaultProps={{captions: []}}
        calculateMetadata={({props})=>({durationInFrames:(props as {total?:number}).total??4200})}/>
      <Composition id="Dispatch1106"
        component={Ep1106} durationInFrames={4200}
        fps={30} width={1080} height={1920} schema={ep1106Schema} defaultProps={{captions: []}}
        calculateMetadata={({props})=>({durationInFrames:(props as {total?:number}).total??4200})}/>
      <Composition id="Dispatch1102"
        component={Ep1102} durationInFrames={4200}
        fps={30} width={1080} height={1920} schema={ep1102Schema} defaultProps={{captions: []}}
        calculateMetadata={({props})=>({durationInFrames:(props as {total?:number}).total??4200})}/>
      <Composition id="Dispatch1101"
        component={Ep1101} durationInFrames={4200}
        fps={30} width={1080} height={1920} schema={ep1101Schema} defaultProps={{captions: []}}
        calculateMetadata={({props})=>({durationInFrames:(props as {total?:number}).total??4200})}/>
      <Composition id="Dispatch1031"
        component={Ep1031} durationInFrames={4200}
        fps={30} width={1080} height={1920} schema={ep1031Schema} defaultProps={{captions: []}}
        calculateMetadata={({props})=>({durationInFrames:(props as {total?:number}).total??4200})}/>
      <Composition id="Dispatch1029"
        component={Ep1029} durationInFrames={3900}
        fps={30} width={1080} height={1920} schema={ep1029Schema} defaultProps={{captions: []}}
        calculateMetadata={({props})=>({durationInFrames:(props as {total?:number}).total??3900})}/>
      <Composition id="Dispatch1028"
        component={Ep1028} durationInFrames={3900}
        fps={30} width={1080} height={1920} schema={ep1028Schema} defaultProps={{captions: []}}
        calculateMetadata={({props})=>({durationInFrames:(props as {total?:number}).total??3900})}/>
      <Composition id="Dispatch1026"
        component={Ep1026} durationInFrames={3900}
        fps={30} width={1080} height={1920} schema={ep1026Schema} defaultProps={{captions: []}}
        calculateMetadata={({props})=>({durationInFrames:(props as {total?:number}).total??3900})}/>
      <Composition id="Dispatch1025"
        component={Ep1025} durationInFrames={3900}
        fps={30} width={1080} height={1920} schema={ep1025Schema} defaultProps={{captions: []}}
        calculateMetadata={({props})=>({durationInFrames:(props as {total?:number}).total??3900})}/>
      <Composition id="Dispatch1024"
        component={Ep1024} durationInFrames={3900}
        fps={30} width={1080} height={1920} schema={ep1024Schema} defaultProps={{captions: []}}
        calculateMetadata={({props})=>({durationInFrames:(props as {total?:number}).total??3900})}/>
      <Composition id="Dispatch1023"
        component={Ep1023} durationInFrames={3900}
        fps={30} width={1080} height={1920} schema={ep1023Schema} defaultProps={{captions: []}}
        calculateMetadata={({props})=>({durationInFrames:(props as {total?:number}).total??3900})}/>
      <Composition id="Dispatch1022"
        component={Ep1022} durationInFrames={3900}
        fps={30} width={1080} height={1920} schema={ep1022Schema} defaultProps={{captions: []}}
        calculateMetadata={({props})=>({durationInFrames:(props as {total?:number}).total??3900})}/>
      <Composition id="Dispatch1021"
        component={Ep1021} durationInFrames={3900}
        fps={30} width={1080} height={1920} schema={ep1021Schema} defaultProps={{captions: []}}
        calculateMetadata={({props})=>({durationInFrames:(props as {total?:number}).total??3900})}/>
      <Composition id="Dispatch1020"
        component={Ep1020} durationInFrames={3900}
        fps={30} width={1080} height={1920} schema={ep1020Schema} defaultProps={{captions: []}}
        calculateMetadata={({props})=>({durationInFrames:(props as {total?:number}).total??3900})}/>
      <Composition id="Dispatch1018"
        component={Ep1018} durationInFrames={3900}
        fps={30} width={1080} height={1920} schema={ep1018Schema} defaultProps={{captions: []}}
        calculateMetadata={({props})=>({durationInFrames:(props as {total?:number}).total??3900})}/>
      <Composition id="Dispatch1017"
        component={Ep1017} durationInFrames={3900}
        fps={30} width={1080} height={1920} schema={ep1017Schema} defaultProps={{captions: []}}
        calculateMetadata={({props})=>({durationInFrames:(props as {total?:number}).total??3900})}/>
      <Composition id="Dispatch1016"
        component={Ep1016} durationInFrames={3900}
        fps={30} width={1080} height={1920} schema={ep1016Schema} defaultProps={{captions: []}}
        calculateMetadata={({props})=>({durationInFrames:(props as {total?:number}).total??3900})}/>
      <Composition id="Dispatch1015"
        component={Ep1015} durationInFrames={3900}
        fps={30} width={1080} height={1920} schema={ep1015Schema} defaultProps={{captions: []}}
        calculateMetadata={({props})=>({durationInFrames:(props as {total?:number}).total??3900})}/>
      <Composition id="Dispatch1011"
        component={Ep1011} durationInFrames={3900}
        fps={30} width={1080} height={1920} schema={ep1011Schema} defaultProps={{captions: []}}
        calculateMetadata={({props})=>({durationInFrames:(props as {total?:number}).total??3900})}/>
      <Composition id="Dispatch1010"
        component={Ep1010} durationInFrames={3760}
        fps={30} width={1080} height={1920} schema={ep1010Schema} defaultProps={{captions: []}}
        calculateMetadata={({props})=>({durationInFrames:(props as {total?:number}).total??3760})}/>
      <Composition id="Dispatch1008"
        component={Ep1008} durationInFrames={3900}
        fps={30} width={1080} height={1920} schema={ep1008Schema} defaultProps={{captions: []}}
        calculateMetadata={({props})=>({durationInFrames:(props as {total?:number}).total??3900})}/>
      <Composition id="Dispatch1007"
        component={Ep1007} durationInFrames={3900}
        fps={30} width={1080} height={1920} schema={ep1007Schema} defaultProps={{captions: []}}
        calculateMetadata={({props})=>({durationInFrames:(props as {total?:number}).total??3900})}/>
      <Composition id="Dispatch1006"
        component={Ep1006} durationInFrames={3930}
        fps={30} width={1080} height={1920} schema={ep1006Schema} defaultProps={{captions: []}}
        calculateMetadata={({props})=>({durationInFrames:(props as {total?:number}).total??3930})}/>
      <Composition id="Dispatch1005"
        component={Ep1005} durationInFrames={3801}
        fps={30} width={1080} height={1920} schema={ep1005Schema} defaultProps={{captions: []}}
        calculateMetadata={({props})=>({durationInFrames:(props as {total?:number}).total??3801})}/>
      <Composition id="Dispatch1003"
        component={Ep1003} durationInFrames={3800}
        fps={30} width={1080} height={1920} schema={ep1003Schema} defaultProps={{captions: []}}
        calculateMetadata={({props})=>({durationInFrames:(props as {total?:number}).total??3800})}/>
      <Composition id="Dispatch1002"
        component={Ep1002} durationInFrames={3803}
        fps={30} width={1080} height={1920} schema={ep1002Schema} defaultProps={{captions: []}}
        calculateMetadata={({props})=>({durationInFrames:(props as {total?:number}).total??3803})}/>
      <Composition id="Dispatch0930"
        component={Ep0930} durationInFrames={4000}
        fps={30} width={1080} height={1920} schema={ep0930Schema}
        defaultProps={{captions: []}} />
      <Composition id="Dispatch0923"
        component={Ep0923} durationInFrames={3673}
        fps={30} width={1080} height={1920} schema={ep0923Schema}
        defaultProps={{captions: []}} />
      <Composition id="Dispatch0919"
        component={Ep0919} durationInFrames={3900}
        fps={30} width={1080} height={1920} schema={ep0919Schema} defaultProps={{captions:[]}}
        calculateMetadata={({props})=>({durationInFrames:(props as {total?:number}).total??3900})}/>
      <Composition id="Dispatch0914"
        component={Ep0914} durationInFrames={3990}
        fps={30} width={1080} height={1920} schema={ep0914Schema} defaultProps={{captions:[]}}
        calculateMetadata={({props})=>({durationInFrames:(props as {total?:number}).total??3990})}/>
      <Composition id="Dispatch0913"
        component={Ep0913} durationInFrames={3900}
        fps={30} width={1080} height={1920} schema={ep0913Schema} defaultProps={{captions:[]}}
        calculateMetadata={({props})=>({durationInFrames:(props as {total?:number}).total??3900})}/>
      <Composition id="Dispatch0911"
        component={Ep0911} durationInFrames={3900}
        fps={30} width={1080} height={1920} schema={ep0911Schema} defaultProps={{captions:[]}}
        calculateMetadata={({props})=>({durationInFrames:(props as {total?:number}).total??3900})}/>
      <Composition id="Dispatch0910"
        component={Ep0910} durationInFrames={3900}
        fps={30} width={1080} height={1920} schema={ep0910Schema} defaultProps={{captions:[]}}
        calculateMetadata={({props})=>({durationInFrames:(props as {total?:number}).total??3900})}/>
      <Composition id="Dispatch0906"
        component={Ep0906} durationInFrames={3900}
        fps={30} width={1080} height={1920} schema={ep0906Schema} defaultProps={{captions:[]}}
        calculateMetadata={({props})=>({durationInFrames:(props as {total?:number}).total??3900})}/>
      <Composition id="Dispatch0903"
        component={Ep0903} durationInFrames={3765}
        fps={30} width={1080} height={1920} schema={ep0903Schema} defaultProps={{captions:[]}}
        calculateMetadata={({props})=>({durationInFrames:(props as {total?:number}).total??3765})}/>
      <Composition
        id="Dispatch0902"
        component={Ep0902}
        durationInFrames={3900}
        fps={30}
        width={1080}
        height={1920}
        schema={ep0902Schema}
        defaultProps={{ captions: [] }}
        calculateMetadata={({ props }) => ({
          durationInFrames: (props as {total?: number}).total ?? 3900,
        })}
      />
      <Composition
        id="Dispatch0901"
        component={Ep0901}
        durationInFrames={3900}
        fps={30}
        width={1080}
        height={1920}
        schema={ep0901Schema}
        defaultProps={{ captions: [] }}
        calculateMetadata={({ props }) => ({
          durationInFrames: (props as {total?: number}).total ?? 3900,
        })}
      />
      <Composition
        id="Dispatch0830"
        component={Ep0830}
        durationInFrames={3855}
        fps={30}
        width={1080}
        height={1920}
        schema={ep0830Schema}
        defaultProps={{ captions: [] }}
        calculateMetadata={({ props }) => ({
          durationInFrames: (props as {total?: number}).total ?? 3855,
        })}
      />
      <Composition
        id="EvidenceLook"
        component={EvidenceLook}
        durationInFrames={180}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="Dispatch0812"
        component={Ep0812}
        durationInFrames={3630}
        fps={30}
        width={1080}
        height={1920}
        schema={ep0812Schema}
        defaultProps={{ captions: [] }}
        calculateMetadata={({ props }) => ({
          durationInFrames: (props as { total?: number }).total ?? 3630,
        })}
      />
      <Composition
        id="Dispatch0809"
        component={Ep0809}
        durationInFrames={3681}
        fps={30}
        width={1080}
        height={1920}
        schema={ep0809Schema}
        defaultProps={{ captions: [] }}
        calculateMetadata={({ props }) => ({
          durationInFrames: (props as { total?: number }).total ?? 3681,
        })}
      />
      <Composition
        id="Dispatch0808"
        component={Ep0808}
        durationInFrames={3786}
        fps={30}
        width={1080}
        height={1920}
        schema={ep0808Schema}
        defaultProps={{ captions: [] }}
        calculateMetadata={({ props }) => ({
          durationInFrames: (props as { total?: number }).total ?? 3786,
        })}
      />
      <Composition
        id="Dispatch0807"
        component={Ep0807}
        durationInFrames={4200}
        fps={30}
        width={1080}
        height={1920}
        schema={ep0807Schema}
        defaultProps={{ captions: [] }}
        calculateMetadata={({ props }) => ({
          durationInFrames: (props as { total?: number }).total ?? 4200,
        })}
      />
      <Composition
        id="Dispatch0806"
        component={Ep0806}
        durationInFrames={3690}
        fps={30}
        width={1080}
        height={1920}
        schema={ep0806Schema}
        defaultProps={{ captions: [] }}
        calculateMetadata={({ props }) => ({
          durationInFrames: (props as { total?: number }).total ?? 3690,
        })}
      />
      <Composition
        id="Dispatch0805"
        component={Ep0805}
        durationInFrames={2664}
        fps={30}
        width={1080}
        height={1920}
        schema={ep0805Schema}
        defaultProps={{ captions: [] }}
        calculateMetadata={({ props }) => ({
          durationInFrames: (props as { total?: number }).total ?? 2664,
        })}
      />
      <Composition
        id="Dispatch0803"
        component={Ep0803}
        durationInFrames={2800}
        fps={30}
        width={1080}
        height={1920}
        schema={ep0803Schema}
        defaultProps={{ captions: [] }}
        calculateMetadata={({ props }) => ({
          durationInFrames: (props as { total?: number }).total ?? 2800,
        })}
      />
      <Composition
        id="Dispatch0729"
        component={Ep0729}
        durationInFrames={1830}
        fps={30}
        width={1080}
        height={1920}
        schema={ep0729Schema}
        defaultProps={{ captions: [] }}
        calculateMetadata={({ props }) => ({
          durationInFrames: (props as {total?: number}).total ?? 1830,
        })}
      />
      <Composition
        id="Dispatch"
        component={Episode}
        durationInFrames={1800}
        fps={30}
        width={1080}
        height={1920}
        schema={episodeSchema}
        defaultProps={{ captions: [] }}
        // Duration follows the VO: read `total` (frames) from episode_props.json so the
        // tail (the S6 button) is never truncated when the narration retimes the piece.
        // Prior bug (2026-07-20): hardcoded 1561 cut the last ~4.5s of a 1699f render.
        // 2026-07-22: default bumped to 1800 (60.0s @ 30fps) to match this run's storyboard.
        calculateMetadata={({ props }) => ({
          durationInFrames: (props as { total?: number }).total ?? 1800,
        })}
      />
      <Composition
        id="BenchLook"
        component={BenchLook}
        durationInFrames={120}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="StationLook"
        component={StationLook}
        durationInFrames={120}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="Standoff"
        component={Standoff}
        durationInFrames={240}
        fps={30}
        width={1080}
        height={1920}
        schema={standoffSchema}
        defaultProps={{ yesCount: 500, noLabel: 'fewer than a dozen in favor' }}
      />
      <Composition
        id="CraftShowcase"
        component={CraftShowcase}
        durationInFrames={120}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="FaunaShowcase"
        component={FaunaShowcase}
        durationInFrames={120}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="TwentyFiveD"
        component={TwentyFiveD}
        durationInFrames={150}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="Nenana3D"
        component={Nenana3D}
        durationInFrames={190}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="BiomeShowcase"
        component={BiomeShowcase}
        durationInFrames={150}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="BiomeShowcase2"
        component={BiomeShowcase2}
        durationInFrames={150}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="BiomeShowcase3"
        component={BiomeShowcase3}
        durationInFrames={150}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="PropsShowcase"
        component={PropsShowcase}
        durationInFrames={150}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="FaunaShowcase2"
        component={FaunaShowcase2}
        durationInFrames={150}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="FaunaShowcase3"
        component={FaunaShowcase3}
        durationInFrames={150}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="FaunaShowcase4"
        component={FaunaShowcase4}
        durationInFrames={150}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="MaterialShowcase"
        component={MaterialShowcase}
        durationInFrames={150}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="FaunaShowcase5"
        component={FaunaShowcase5}
        durationInFrames={150}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="FishShowcase"
        component={FishShowcase}
        durationInFrames={90}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="CityShowcase"
        component={CityShowcase}
        durationInFrames={90}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="BorealFlat"
        component={BorealFlat}
        durationInFrames={150}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="GateLook"
        component={GateLook}
        durationInFrames={120}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="UnderIceLook"
        component={UnderIceLook}
        durationInFrames={120}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="Dispatch0730"
        component={Ep0730}
        durationInFrames={2001}
        fps={30}
        width={1080}
        height={1920}
        schema={ep0730Schema}
        defaultProps={{ captions: [] }}
        calculateMetadata={({ props }) => ({
          durationInFrames: (props as {total?: number}).total ?? 2001,
        })}
      />
      <Composition
        id="Dispatch0731"
        component={Ep0731}
        durationInFrames={2799}
        fps={30}
        width={1080}
        height={1920}
        schema={ep0731Schema}
        defaultProps={{ captions: [] }}
        calculateMetadata={({ props }) => ({
          durationInFrames: (props as {total?: number}).total ?? 2799,
        })}
      />
      <Composition
        id="Dispatch0802"
        component={Ep0802}
        durationInFrames={2964}
        fps={30}
        width={1080}
        height={1920}
        schema={ep0802Schema}
        defaultProps={{ captions: [] }}
        calculateMetadata={({ props }) => ({
          durationInFrames: (props as {total?: number}).total ?? 2964,
        })}
      />
      <Composition
        id="Ep0813"
        component={Ep0813}
        durationInFrames={3900}
        fps={30}
        width={1080}
        height={1920}
        schema={ep0813Schema}
        defaultProps={{ captions: [] }}
        calculateMetadata={({ props }) => ({
          durationInFrames: (props as {total?: number}).total ?? 3900,
        })}
      />
    </>
  );
};
