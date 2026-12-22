import type { DiseaseId, DiseaseMeta } from '../types/game';

export const DISEASE_CATALOG: Record<DiseaseId, DiseaseMeta> = {
  // ---- Mild / Physiological (5) ----
  MORNING_ADHESION: {
    id: 'MORNING_ADHESION',
    name: '晨起尿道口短暂粘连（轻度）',
    short: '晨起粘连',
    category: 'mild',
    color: '#0CA678',
    effectDesc: '开局前 25% 水量短暂分叉并微偏，冲开后自动恢复正常',
    symptoms:
      '仅在早上第一次排尿时出现短暂分叉或喷偏，排尿几秒后或第二次排尿即恢复正常，无疼痛感。',
    treatment:
      '属正常生理现象，无需治疗；平时注意局部清洁、睡前适当饮水即可。',
  },
  POST_EJAC_RESIDUE: {
    id: 'POST_EJAC_RESIDUE',
    name: '射精后残留物堵塞（轻度）',
    short: '残留物堵塞',
    category: 'mild',
    color: '#20C997',
    effectDesc: '开局前 30% 水量出现散射与分叉，冲刷后逐渐收束',
    symptoms:
      '性生活或自慰后短时间内排尿分叉、散射，因精液或前列腺液残留在尿道内导致。',
    treatment:
      '属正常生理现象，无需用药；排尿前可轻轻清洗尿道口，或排尿时自然冲刷干净即可。',
  },
  DEHYDRATION: {
    id: 'DEHYDRATION',
    name: '饮水过少 / 尿液浓缩（轻度）',
    short: '饮水过少',
    category: 'mild',
    color: '#D97706',
    effectDesc: '尿液颜色变深黄，水压降低约 18%，射程变短且尾段更早滴漏',
    symptoms:
      '尿液颜色偏黄、尿量少、冲力不足，水流容易散开或射程变短、滴漏。',
    treatment:
      '增加日常饮水量，保持尿液清亮淡黄，通常补水后即可快速恢复正常尿流。',
  },
  OVERFULL_BLADDER: {
    id: 'OVERFULL_BLADDER',
    name: '憋尿过久 / 膀胱过度充盈（轻度）',
    short: '憋尿过久',
    category: 'mild',
    color: '#E67700',
    effectDesc: '前 15% 水压暴涨易滋高，中后段出现疲劳、水压周期性波动',
    symptoms:
      '憋尿后初次排尿初期压力过高、喷溅剧烈，随后可能因逼尿肌短暂疲劳而出现尿流不稳。',
    treatment:
      '避免长时间憋尿，有尿意时及时排出，一般休息调整后可自行恢复。',
  },
  PROLONGED_SITTING: {
    id: 'PROLONGED_SITTING',
    name: '久坐或轻微充血（轻度）',
    short: '久坐充血',
    category: 'mild',
    color: '#3B5BDB',
    effectDesc: '水流持续略微侧偏，射程小幅缩短',
    symptoms:
      '长时间骑车、久坐后偶发尿线微微偏斜或变细，伴轻微会阴部不适，休息后好转。',
    treatment:
      '避免久坐，每隔1小时起身活动，选择软硬适中的座椅，必要时可温水坐浴促进局部循环。',
  },

  // ---- Pathological (10) ----
  URETHRITIS: {
    id: 'URETHRITIS',
    name: '尿道炎 / 淋菌性尿道炎',
    short: '尿道炎',
    category: 'pathological',
    color: '#E03131',
    effectDesc: '水流持续散射并伴随分叉，偶发刺痛导致仰角突抖',
    symptoms:
      '尿线分叉、散射或偏斜；常伴有尿频、尿急、排尿刺痛及尿道口红肿或有分泌物。',
    treatment:
      '挂泌尿外科做尿常规及分泌物检查；根据病原体类型遵医嘱使用抗生素治疗，期间多喝水、避免辛辣饮食与性生活。',
  },
  URETHRAL_STRICTURE: {
    id: 'URETHRAL_STRICTURE',
    name: '尿道狭窄',
    short: '尿道狭窄',
    category: 'pathological',
    color: '#C2255C',
    effectDesc: '水柱变细、射程缩短约 25%，并持续伴随分叉',
    symptoms:
      '尿线明显变细、射程变短、分叉、排尿费力，常感觉尿不尽；多有外伤、感染或导尿手术史。',
    treatment:
      '轻度可通过尿道扩张术改善；严重或反复发作者通常需进行尿道内切开术或尿道成形术。',
  },
  MEATAL_CYST: {
    id: 'MEATAL_CYST',
    name: '尿道口囊肿 / 息肉 / 尖锐湿疣',
    short: '尿道口肿物',
    category: 'pathological',
    color: '#9C36B5',
    effectDesc: '每隔 2~3 秒突发一次方向骤偏或阻挡分叉',
    symptoms:
      '尿道口附近可见小肿物或赘生物，直接阻挡水流，导致方向突然偏移或分叉。',
    treatment:
      '需就医明确肿物性质；一般采用激光、冷冻、电灼或外科微创切除，病毒感染（如湿疣）需配合抗病毒及防复发治疗。',
  },
  URETHRAL_STONE: {
    id: 'URETHRAL_STONE',
    name: '尿道结石',
    short: '尿道结石',
    category: 'pathological',
    color: '#D9480F',
    effectDesc: '发射中途随机出现短暂卡顿断流，并伴随剧烈偏斜',
    symptoms:
      '排尿时尿线突然分叉、偏斜甚至中断，常伴随尿道剧烈刺痛或血尿。',
    treatment:
      '小结石可通过多喝水、遵医嘱口服排石药促进排出；卡顿严重者需进行尿道镜取石或碎石治疗。',
  },
  PROSTATITIS: {
    id: 'PROSTATITIS',
    name: '前列腺炎',
    short: '前列腺炎',
    category: 'pathological',
    color: '#F08C00',
    effectDesc: '水压偏弱（约 -20%）且水流散射并分叉，落点发散',
    symptoms:
      '排尿无力、分叉、散射，伴有会阴部或小腹酸胀、尿频、尿不尽感。',
    treatment:
      '药物治疗为主（如α受体阻滞剂、抗生素或植物制剂），配合温水坐浴、规律作息、避免久坐和饮酒。',
  },
  BPH: {
    id: 'BPH',
    name: '前列腺增生（肥大）',
    short: '前列腺增生',
    category: 'pathological',
    color: '#862E9C',
    effectDesc: '射程显著缩短（约 -28%），尾段更早进入滴沥模式',
    symptoms:
      '多见于中老年男性；尿线变细、射程明显缩短、滴沥、排尿费力及夜尿增多。',
    treatment:
      '轻中度可长期服药控制（如改善排尿症状的受体阻滞剂及缩小腺体的药物）；药物无效或出现并发症者需微创手术（如经尿道前列腺电切/激光术）。',
  },
  PHIMOSIS: {
    id: 'PHIMOSIS',
    name: '包茎 / 包皮过长',
    short: '包茎过长',
    category: 'pathological',
    color: '#E8590C',
    effectDesc: '水流呈喷壶状大幅散射乱溅，方向较难精准控制',
    symptoms:
      '排尿时包皮鼓包，尿液从狭窄口挤出导致方向难控、乱溅；易藏污纳垢。',
    treatment:
      '注意日常清洗，排尿时尽量翻起包皮；若反复发炎或属于真性包茎，建议行包皮环切手术。',
  },
  BALANITIS: {
    id: 'BALANITIS',
    name: '包皮龟头炎',
    short: '包皮龟头炎',
    category: 'pathological',
    color: '#C92A2A',
    effectDesc: '出口形态不稳，发射仰角与左右方向持续漂移',
    symptoms:
      '包皮口或尿道口红肿、粘连、瘙痒或有分泌物，改变水流出口形态。',
    treatment:
      '保持局部清洁干燥；根据感染类型（细菌或真菌）遵医嘱外用抗生素或抗真菌药膏，必要时配合口服药物。',
  },
  HYPOSPADIAS: {
    id: 'HYPOSPADIAS',
    name: '尿道下裂 / 尿道上裂',
    short: '尿道下/上裂',
    category: 'pathological',
    color: '#5F3DC4',
    effectDesc: '发射方向存在固定大幅下偏角（约 -11°），需抬高仰角补偿',
    symptoms:
      '先天性发育异常，尿道开口偏离龟头顶端（偏向下方、上方或根部），尿流严重向下或向旁喷射。',
    treatment:
      '无法通过药物改善，通常需在专科医生评估后进行尿道成形整形手术矫正。',
  },
  NEUROGENIC_BLADDER: {
    id: 'NEUROGENIC_BLADDER',
    name: '神经源性膀胱',
    short: '神经源性膀胱',
    category: 'pathological',
    color: '#1971C2',
    effectDesc: '水压无力且每隔约 1.5 秒出现短暂失压断续',
    symptoms:
      '排尿无力、射程短、断断续续，难以稳定控制落点；常有糖尿病、脊髓损伤或腰椎间盘突出病史。',
    treatment:
      '积极治疗原发病（如控制血糖、处理腰椎问题）；配合膀胱功能训练、盆底肌锻炼，必要时在医生指导下使用药物或间歇导尿。',
  },
};

export const MILD_DISEASE_IDS: DiseaseId[] = [
  'MORNING_ADHESION',
  'POST_EJAC_RESIDUE',
  'DEHYDRATION',
  'OVERFULL_BLADDER',
  'PROLONGED_SITTING',
];

export const PATHOLOGICAL_DISEASE_IDS: DiseaseId[] = [
  'URETHRITIS',
  'URETHRAL_STRICTURE',
  'MEATAL_CYST',
  'URETHRAL_STONE',
  'PROSTATITIS',
  'BPH',
  'PHIMOSIS',
  'BALANITIS',
  'HYPOSPADIAS',
  'NEUROGENIC_BLADDER',
];

export const ALL_DISEASE_IDS: DiseaseId[] = [
  ...MILD_DISEASE_IDS,
  ...PATHOLOGICAL_DISEASE_IDS,
];
