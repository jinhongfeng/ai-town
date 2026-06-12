(function () {
  "use strict";

  const PHASER_CDN_TIMEOUT = 3500;
  const WORLD_WIDTH = 1120;
  const WORLD_HEIGHT = 700;
  const MAX_LOG = 22;
  const MAX_STORY = 48;
  const MAX_MEMORY = 7;
  const LLM_STORAGE_KEY = "ai-town-llm-config";
  const DIRECTOR_KINDS = new Set(["system", "chat", "argue", "romance", "shop", "market"]);
  const LLM_COOLDOWN_MS = 45000;

  const places = {
    plaza: { name: "钟楼广场", x: 560, y: 350, w: 190, h: 138, color: 0xe8dd98 },
    bakery: { name: "麦穗面包店", x: 178, y: 150, w: 174, h: 104, color: 0xd9a047 },
    florist: { name: "青藤花店", x: 884, y: 148, w: 166, h: 106, color: 0x75b96d },
    workshop: { name: "修理工坊", x: 214, y: 552, w: 184, h: 106, color: 0x8d9ab4 },
    library: { name: "旧书馆", x: 842, y: 546, w: 172, h: 112, color: 0x6d87bf },
    cafe: { name: "河岸咖啡", x: 550, y: 112, w: 176, h: 96, color: 0xc9785b },
    garden: { name: "公共菜园", x: 552, y: 586, w: 210, h: 92, color: 0x7aa85b }
  };

  const npcBlueprints = [
    {
      id: "lin",
      name: "林岚",
      role: "面包店主",
      color: 0xd98d3f,
      home: "bakery",
      shop: { place: "bakery", goods: "蜂蜜面包", openFrom: 7, openTo: 15 },
      traits: ["慷慨", "守时", "护短"],
      personality: { warmth: 82, patience: 68, curiosity: 44, ambition: 57, romance: 40 },
      schedule: [
        { from: 6, to: 10, place: "bakery", action: "烤第一炉面包" },
        { from: 10, to: 13, place: "plaza", action: "给路人试吃新品" },
        { from: 13, to: 16, place: "bakery", action: "照看柜台" },
        { from: 16, to: 20, place: "cafe", action: "整理今日账本" },
        { from: 20, to: 24, place: "bakery", action: "准备明天的面团" }
      ]
    },
    {
      id: "mo",
      name: "莫青",
      role: "花店学徒",
      color: 0x58b76f,
      home: "florist",
      shop: { place: "florist", goods: "蓝铃花束", openFrom: 8, openTo: 17 },
      traits: ["浪漫", "敏感", "好奇"],
      personality: { warmth: 74, patience: 42, curiosity: 80, ambition: 38, romance: 86 },
      schedule: [
        { from: 6, to: 9, place: "garden", action: "给花苗浇水" },
        { from: 9, to: 13, place: "florist", action: "搭配花束" },
        { from: 13, to: 16, place: "plaza", action: "观察镇民的表情" },
        { from: 16, to: 19, place: "library", action: "摘抄植物传说" },
        { from: 19, to: 24, place: "florist", action: "写没有寄出的信" }
      ]
    },
    {
      id: "qiao",
      name: "乔石",
      role: "修理匠",
      color: 0x7e8fa8,
      home: "workshop",
      shop: { place: "workshop", goods: "齿轮挂坠", openFrom: 9, openTo: 18 },
      traits: ["固执", "可靠", "嘴硬"],
      personality: { warmth: 38, patience: 35, curiosity: 62, ambition: 73, romance: 28 },
      schedule: [
        { from: 6, to: 11, place: "workshop", action: "修镇上的水泵" },
        { from: 11, to: 14, place: "plaza", action: "检查钟楼机械" },
        { from: 14, to: 18, place: "workshop", action: "接待维修订单" },
        { from: 18, to: 21, place: "cafe", action: "听别人聊天但假装没听" },
        { from: 21, to: 24, place: "workshop", action: "给旧收音机换零件" }
      ]
    },
    {
      id: "yan",
      name: "颜书",
      role: "旧书馆管理员",
      color: 0x617ac2,
      home: "library",
      traits: ["冷静", "记仇", "细心"],
      personality: { warmth: 46, patience: 86, curiosity: 74, ambition: 45, romance: 52 },
      schedule: [
        { from: 6, to: 9, place: "library", action: "整理还书箱" },
        { from: 9, to: 12, place: "plaza", action: "记录镇民传闻" },
        { from: 12, to: 17, place: "library", action: "推荐书和保持安静" },
        { from: 17, to: 20, place: "garden", action: "读一本旧日记" },
        { from: 20, to: 24, place: "library", action: "写小镇编年史" }
      ]
    },
    {
      id: "tang",
      name: "唐梨",
      role: "咖啡师",
      color: 0xbe6a54,
      home: "cafe",
      shop: { place: "cafe", goods: "月桂拿铁", openFrom: 8, openTo: 22 },
      traits: ["八卦", "机敏", "会圆场"],
      personality: { warmth: 78, patience: 58, curiosity: 88, ambition: 66, romance: 62 },
      schedule: [
        { from: 6, to: 9, place: "cafe", action: "磨今天第一批咖啡豆" },
        { from: 9, to: 12, place: "plaza", action: "收集新鲜八卦" },
        { from: 12, to: 18, place: "cafe", action: "招呼熟客" },
        { from: 18, to: 21, place: "plaza", action: "撮合看起来别扭的人" },
        { from: 21, to: 24, place: "cafe", action: "关店并清点杯子" }
      ]
    },
    {
      id: "bei",
      name: "贝南",
      role: "流浪画家",
      color: 0xc7a247,
      home: "plaza",
      traits: ["自由", "健忘", "真诚"],
      personality: { warmth: 64, patience: 47, curiosity: 92, ambition: 28, romance: 76 },
      schedule: [
        { from: 6, to: 10, place: "garden", action: "画晨雾里的菜园" },
        { from: 10, to: 13, place: "plaza", action: "给路人画速写" },
        { from: 13, to: 17, place: "library", action: "寻找画册灵感" },
        { from: 17, to: 21, place: "cafe", action: "用画换晚餐" },
        { from: 21, to: 24, place: "plaza", action: "在钟楼下看星星" }
      ]
    }
  ];

  const ui = {};
  const bootState = createInitialState();
  let sceneRef = null;

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  function escapeHtml(value) {
    return String(value ?? "").replace(/[&<>"']/g, (char) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      "\"": "&quot;",
      "'": "&#39;"
    })[char]);
  }

  function compactText(value, max = 110) {
    const text = String(value || "").replace(/\s+/g, " ").trim();
    return text.length > max ? `${text.slice(0, max - 1)}…` : text;
  }

  function safeInteger(value, fallback, min, max) {
    const parsed = Math.round(Number(value));
    return Number.isFinite(parsed) ? clamp(parsed, min, max) : fallback;
  }

  function nowMs() {
    return window.performance.now();
  }

  function formatTime(minutes) {
    const normalized = ((Math.floor(minutes) % 1440) + 1440) % 1440;
    const hour = Math.floor(normalized / 60).toString().padStart(2, "0");
    const minute = (normalized % 60).toString().padStart(2, "0");
    return `${hour}:${minute}`;
  }

  function hourOf(minutes) {
    return (minutes / 60) % 24;
  }

  function scheduleFor(npc, minutes) {
    const hour = hourOf(minutes);
    return npc.schedule.find((slot) => hour >= slot.from && hour < slot.to) || npc.schedule[0];
  }

  function relationLabel(score) {
    if (score >= 72) return "亲密";
    if (score >= 42) return "友好";
    if (score >= 10) return "熟悉";
    if (score >= -15) return "微妙";
    return "紧张";
  }

  function relationKind(score) {
    if (score < -15) return "negative";
    if (score > 35) return "positive";
    return "neutral";
  }

  function createInitialState() {
    const npcs = npcBlueprints.map((base, index) => {
      const place = places[base.home];
      return {
        ...base,
        x: place.x + (index % 2 === 0 ? -22 : 22),
        y: place.y + (index % 3 === 0 ? -18 : 18),
        target: { x: place.x, y: place.y, place: base.home },
        memory: [`${base.name} 今天醒来时记得自己的目标：${base.schedule[0].action}。`],
        mood: "平静",
        currentAction: base.schedule[0].action,
        targetLockedUntil: 0,
        bubbleUntil: 0,
        bubbleText: "",
        sprite: null,
        bodySprite: null,
        headSprite: null,
        hairSprite: null,
        roleIcon: null,
        nameLabel: null,
        bubble: null,
        destinationMarker: null
      };
    });

    const relationships = {};
    for (const npc of npcs) {
      relationships[npc.id] = {};
      for (const other of npcs) {
        if (npc.id === other.id) continue;
        relationships[npc.id][other.id] = baseRelation(npc, other);
      }
    }

    return {
      minutes: 7 * 60,
      speed: 1,
      paused: false,
      selectedId: npcs[0].id,
      npcs,
      relationships,
      log: [],
      story: [],
      eventCount: 0,
      nextEventAt: 0,
      marketModeUntil: 0,
      tension: "平稳"
    };
  }

  function baseRelation(a, b) {
    const warmth = (a.personality.warmth + b.personality.warmth) / 4;
    const patienceGap = Math.abs(a.personality.patience - b.personality.patience) / 3;
    const romanceLift = (a.personality.romance + b.personality.romance) / 10;
    return Math.round(clamp(warmth + romanceLift - patienceGap - 8, -20, 62));
  }

  function setRelation(state, aId, bId, delta) {
    state.relationships[aId][bId] = clamp(state.relationships[aId][bId] + delta, -60, 100);
    state.relationships[bId][aId] = clamp(state.relationships[bId][aId] + delta, -60, 100);
  }

  function addMemory(npc, text) {
    npc.memory.unshift(text);
    npc.memory = npc.memory.slice(0, MAX_MEMORY);
  }

  function addLog(state, event) {
    state.eventCount += 1;
    const entry = { ...event, time: formatTime(state.minutes), id: state.eventCount };
    state.log.unshift(entry);
    state.log = state.log.slice(0, MAX_LOG);
    if (shouldRecordStory(event)) {
      state.story.push(entry);
      state.story = state.story.slice(-MAX_STORY);
    }
    renderLog(state);
    renderStoryTimeline(state);
  }

  function shouldRecordStory(event) {
    return event && event.kind !== "system";
  }

  function getNpc(state, id) {
    return state.npcs.find((npc) => npc.id === id);
  }

  function sceneTimeNow() {
    return sceneRef ? sceneRef.time.now : window.performance.now();
  }

  function setNpcTarget(npc, placeId, index = 0, holdMs = 9000, action = "") {
    const place = places[placeId] || places.plaza;
    npc.target = {
      x: place.x + offsetFor(`${npc.id}-${placeId}-${index}`, 46),
      y: place.y + offsetFor(`${placeId}-${npc.id}-${index}`, 34),
      place: placeId
    };
    npc.targetLockedUntil = sceneTimeNow() + holdMs;
    if (action) {
      npc.currentAction = action;
    }
  }

  function releaseNpcTargets(state) {
    state.npcs.forEach((npc) => {
      npc.targetLockedUntil = 0;
    });
  }

  const dialogueEngine = {
    mode: "mock",
    endpoint: "",
    apiKey: "",
    model: "gpt-4o-mini",
    temperature: 0.7,
    enabled: false,
    cooldownUntil: 0,
    cooldownReason: "",
    async compose(event) {
      if (this.enabled && this.endpoint && this.apiKey && !isLlmCoolingDown()) {
        try {
          return await requestLlmDialogue(this, event);
        } catch (error) {
          const state = sceneRef ? sceneRef.simState : bootState;
          noteLlmFailure(error);
          if (!isRateLimitError(error)) {
            addLog(state, {
              kind: "system",
              text: `LLM 调用失败，已回退到本地模拟：${error.message}`,
              effect: "检查设置里的 URL、API Key、模型名和浏览器跨域限制。"
            });
          }
        }
      }
      const { kind, a, b, place, item } = event;
      const placeName = places[place]?.name || "小镇";
      const templates = {
        chat: [
          `${a.name}提到${placeName}今天的风向，${b.name}把这件小事记成了新的谈资。`,
          `${b.name}问起${a.name}的日程，${a.name}认真解释，关系变得更自然。`
        ],
        argue: [
          `${a.name}觉得${b.name}误会了自己，两人在${placeName}把话说得有点重。`,
          `${b.name}指出一个旧问题，${a.name}嘴上不服，心里却记下了。`
        ],
        romance: [
          `${a.name}把一句普通问候说得太认真，${b.name}在${placeName}停顿了很久。`,
          `${b.name}送出一个小小暗示，${a.name}决定明天找机会回应。`
        ],
        shop: [
          `${a.name}把${item}推荐给${b.name}，这笔小买卖让两个人都开心。`,
          `${b.name}买下${item}，${a.name}顺手附赠了一个镇上的传闻。`
        ],
        market: [
          `临时市集让${a.name}和${b.name}碰到一起，他们交换了最近最在意的事。`
        ]
      };
      const bucket = templates[kind] || templates.chat;
      return bucket[(event.seed + bucket.length) % bucket.length];
    }
  };

  window.AITown = {
    configureLLM(config) {
      applyLlmConfig({ ...config, enabled: true });
    },
    useMockLLM() {
      applyLlmConfig({ enabled: false, endpoint: "", apiKey: "", model: dialogueEngine.model, temperature: dialogueEngine.temperature });
    },
    snapshot() {
      return sceneRef ? JSON.parse(JSON.stringify(sceneRef.simState, ["minutes", "speed", "paused", "selectedId", "relationships", "log", "story", "eventCount", "tension"])) : null;
    }
  };

  function normalizeEndpoint(endpoint) {
    const value = String(endpoint || "").trim();
    if (!value) return "";
    if (value.endsWith("/chat/completions")) return value;
    const cleaned = value.replace(/\/+$/, "");
    if (cleaned.endsWith("/v1")) return `${cleaned}/chat/completions`;
    return `${cleaned}/v1/chat/completions`;
  }

  function safeParseJson(text, fallback) {
    try {
      const parsed = JSON.parse(text);
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
        return fallback;
      }
      return parsed;
    } catch (_error) {
      return fallback;
    }
  }

  function extractJsonObject(text) {
    const raw = String(text || "").trim().replace(/^```(?:json)?/i, "").replace(/```$/i, "").trim();
    if (!raw) return {};
    const direct = safeParseJson(raw, null);
    if (direct) return direct;
    const first = raw.indexOf("{");
    const last = raw.lastIndexOf("}");
    if (first >= 0 && last > first) {
      return safeParseJson(raw.slice(first, last + 1), {});
    }
    return {};
  }

  function isRateLimitError(error) {
    const message = String(error?.message || error || "");
    return /\b429\b|too many requests|rate limit|quota/i.test(message);
  }

  function noteLlmFailure(error) {
    if (isRateLimitError(error)) {
      dialogueEngine.cooldownUntil = nowMs() + LLM_COOLDOWN_MS;
      dialogueEngine.cooldownReason = "请求过多，已临时切到本地生成";
      updateLlmUi();
    }
  }

  function isLlmCoolingDown() {
    if (!dialogueEngine.cooldownUntil) return false;
    if (nowMs() < dialogueEngine.cooldownUntil) return true;
    dialogueEngine.cooldownUntil = 0;
    dialogueEngine.cooldownReason = "";
    updateLlmUi();
    return false;
  }

  function llmReadyForRequest() {
    return Boolean(dialogueEngine.enabled && dialogueEngine.endpoint && dialogueEngine.apiKey && !isLlmCoolingDown());
  }

  function placeIcon(id) {
    return {
      plaza: "⏱",
      bakery: "🍞",
      florist: "✿",
      workshop: "⚙",
      library: "▤",
      cafe: "☕",
      garden: "☘"
    }[id] || "◆";
  }

  function buildingRoofColor(id) {
    return {
      bakery: 0xb46633,
      florist: 0x4f9a61,
      workshop: 0x596b75,
      library: 0x4d629d,
      cafe: 0xa95343
    }[id] || 0x8b6b48;
  }

  function npcRoleIcon(npc) {
    if (npc.id === "lin") return "🍞";
    if (npc.id === "mo") return "✿";
    if (npc.id === "qiao") return "⚙";
    if (npc.id === "yan") return "▤";
    if (npc.id === "tang") return "☕";
    if (npc.id === "bei") return "✎";
    return "•";
  }

  function loadLlmConfig() {
    let saved = {};
    try {
      saved = safeParseJson(window.localStorage.getItem(LLM_STORAGE_KEY), {});
    } catch (_error) {
      saved = {};
    }
    return {
      enabled: Boolean(saved.enabled),
      endpoint: saved.endpoint || "",
      apiKey: saved.apiKey || "",
      model: saved.model || "gpt-4o-mini",
      temperature: Number.isFinite(Number(saved.temperature)) ? Number(saved.temperature) : 0.7
    };
  }

  function persistLlmConfig(config) {
    try {
      window.localStorage.setItem(LLM_STORAGE_KEY, JSON.stringify(config));
    } catch (_error) {
      addLog(sceneRef ? sceneRef.simState : bootState, {
        kind: "system",
        text: "浏览器没有允许写入本地存储，本次 LLM 配置只在当前页面生效。",
        effect: "刷新页面后需要重新填写。"
      });
    }
  }

  function applyLlmConfig(config) {
    const nextConfig = config && typeof config === "object" ? config : {};
    dialogueEngine.enabled = Boolean(nextConfig.enabled);
    dialogueEngine.mode = dialogueEngine.enabled ? "api" : "mock";
    dialogueEngine.endpoint = String(nextConfig.endpoint || "").trim();
    dialogueEngine.apiKey = String(nextConfig.apiKey || "").trim();
    dialogueEngine.model = String(nextConfig.model || "gpt-4o-mini").trim();
    dialogueEngine.temperature = clamp(Number(nextConfig.temperature || 0.7), 0, 1.5);
    updateLlmUi();
  }

  async function requestLlmDialogue(config, event) {
    const endpoint = normalizeEndpoint(config.endpoint);
    if (!endpoint) throw new Error("缺少接口 URL");
    const prompt = buildDialoguePrompt(event);
    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${config.apiKey}`
      },
      body: JSON.stringify({
        model: config.model,
        temperature: config.temperature,
        messages: [
          {
            role: "system",
            content: "你是小镇模拟器的事件旁白，只输出一句中文事件描述，45字以内。不要解释，不要使用列表。"
          },
          {
            role: "user",
            content: prompt
          }
        ]
      })
    });
    if (!response.ok) {
      const message = await response.text();
      throw new Error(`${response.status} ${message.slice(0, 80)}`);
    }
    const data = await response.json();
    const text = data?.choices?.[0]?.message?.content || data?.choices?.[0]?.text || "";
    if (!text.trim()) throw new Error("响应里没有可用文本");
    return text.trim().replace(/^["“]|["”]$/g, "");
  }

  async function requestDirectorPlan(prompt, state) {
    const endpoint = normalizeEndpoint(dialogueEngine.endpoint);
    if (!endpoint) throw new Error("缺少接口 URL");
    if (!dialogueEngine.apiKey) throw new Error("缺少 API Key");
    const selected = getNpc(state, state.selectedId) || state.npcs[0];
    const npcContext = state.npcs.map((npc) => {
      const relation = state.relationships[selected.id]?.[npc.id];
      const relationText = npc.id === selected.id ? "当前选中" : `与${selected.name}关系${relation}`;
      return `${npc.id}:${npc.name}(${npc.role}，性格:${npc.traits.join("、")}，心情:${npc.mood}，${relationText})`;
    }).join("\n");
    const placeContext = Object.entries(places).map(([id, place]) => `${id}:${place.name}`).join("，");
    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${dialogueEngine.apiKey}`
      },
      body: JSON.stringify({
        model: dialogueEngine.model,
        temperature: dialogueEngine.temperature,
        messages: [
          {
            role: "system",
            content: "你是 AI 小镇模拟器的导演事件规划器。只输出一个 JSON 对象，不要 Markdown，不要解释。JSON 字段：kind,npcIds,place,relationDelta,moods,memories,logText,effectText。kind 只能是 chat/argue/romance/shop/market/system。npcIds 使用给定 id，1到3个。place 使用给定地点 id。relationDelta 为 -30 到 30 的整数。moods 和 memories 的 key 使用 npc id，中文短句。"
          },
          {
            role: "user",
            content: [
              `导演输入：${prompt}`,
              `当前选中：${selected.id}:${selected.name}`,
              `NPC 列表：\n${npcContext}`,
              `地点列表：${placeContext}`,
              "请把这句剧情变成能写入模拟器的事件计划。"
            ].join("\n\n")
          }
        ]
      })
    });
    if (!response.ok) {
      const message = await response.text();
      throw new Error(`${response.status} ${message.slice(0, 80)}`);
    }
    const data = await response.json();
    const text = data?.choices?.[0]?.message?.content || data?.choices?.[0]?.text || "";
    return normalizeDirectorPlan(extractJsonObject(text), state, prompt);
  }

  function normalizeDirectorPlan(rawPlan, state, prompt) {
    const plan = rawPlan && typeof rawPlan === "object" ? rawPlan : {};
    const kind = DIRECTOR_KINDS.has(plan.kind) ? plan.kind : inferKindFromPrompt(prompt);
    const npcIds = Array.isArray(plan.npcIds)
      ? plan.npcIds.map((id) => String(id)).filter((id) => getNpc(state, id)).slice(0, 3)
      : [];
    const fallbackNpcIds = pickNpcIdsFromPrompt(prompt, state);
    const uniqueNpcIds = [...new Set([...npcIds, ...fallbackNpcIds])].slice(0, 3);
    const place = places[plan.place] ? plan.place : inferPlaceFromPrompt(prompt, uniqueNpcIds, state);
    const relationDelta = safeInteger(plan.relationDelta, deltaForKind(kind), -30, 30);
    return {
      kind,
      npcIds: uniqueNpcIds.length ? uniqueNpcIds : fallbackNpcIds,
      place,
      relationDelta,
      moods: sanitizeStringMap(plan.moods, 10),
      memories: sanitizeStringMap(plan.memories, 74),
      logText: compactText(plan.logText || localLogText(prompt, kind, uniqueNpcIds, place, state), 92),
      effectText: compactText(plan.effectText || effectTextFor(kind, relationDelta), 96)
    };
  }

  function sanitizeStringMap(value, maxLength) {
    if (!value || typeof value !== "object" || Array.isArray(value)) return {};
    const result = {};
    Object.entries(value).forEach(([key, text]) => {
      result[String(key)] = compactText(text, maxLength);
    });
    return result;
  }

  function buildDialoguePrompt(event) {
    const { kind, a, b, place, item } = event;
    const relation = sceneRef ? sceneRef.simState.relationships[a.id][b.id] : bootState.relationships[a.id][b.id];
    return [
      `事件类型：${kindLabel(kind)}`,
      `地点：${places[place]?.name || "小镇"}`,
      `NPC A：${a.name}，${a.role}，性格：${a.traits.join("、")}，心情：${a.mood}`,
      `NPC B：${b.name}，${b.role}，性格：${b.traits.join("、")}，心情：${b.mood}`,
      `当前关系值：${relation}`,
      item ? `交易物品：${item}` : "",
      "请写一句有画面感的中文事件描述，体现记忆、性格或关系变化。"
    ].filter(Boolean).join("\n");
  }

  function createTownSceneClass(PhaserRuntime) {
    return class TownScene extends PhaserRuntime.Scene {
      constructor() {
        super("TownScene");
        this.simState = createInitialState();
        this.roadGraphics = null;
        this.selectionRing = null;
        this.relationGraphics = null;
      }

      create() {
        sceneRef = this;
        this.simState = bootState;
        setupUi(this.simState);
        this.drawTown();
        this.relationGraphics = this.add.graphics().setDepth(24);
        this.selectionRing = this.add.circle(0, 0, 26).setStrokeStyle(3, 0xf7e27b, 0.95).setVisible(false).setDepth(31);
        this.createNpcs();
        this.input.on("gameobjectdown", (_pointer, target) => {
          if (target.getData("npcId")) {
            selectNpc(target.getData("npcId"));
          }
        });
        this.simState.nextEventAt = this.time.now + 1800;
        pushOpeningEvents(this.simState);
        refreshUi(this.simState);
      }

      update(time, delta) {
        const state = this.simState;
        if (!state.paused) {
          state.minutes += delta * 0.0028 * state.speed;
          updateNpcSchedules(state);
          moveNpcs(state, delta);
          if (time >= state.nextEventAt) {
            runTownEvent(state, time);
            state.nextEventAt = time + 2800 / Math.sqrt(state.speed);
          }
        }
        this.updateNpcSprites(time);
        this.drawRelations();
        ui.clockText.textContent = formatTime(state.minutes);
        ui.tensionText.textContent = state.tension;
      }

      drawTown() {
        this.add.rectangle(WORLD_WIDTH / 2, WORLD_HEIGHT / 2, WORLD_WIDTH, WORLD_HEIGHT, 0xb9dea5);
        const field = this.add.graphics();
        field.fillStyle(0x9dd489, 1);
        field.fillRoundedRect(28, 30, 262, 172, 22);
        field.fillRoundedRect(760, 32, 310, 168, 22);
        field.fillRoundedRect(372, 504, 372, 144, 22);
        field.fillStyle(0x82bd70, 0.72);
        for (let i = 0; i < 58; i += 1) {
          const x = 22 + ((i * 83) % 1080);
          const y = 42 + ((i * 47) % 624);
          field.fillCircle(x, y, 2 + (i % 3));
        }
        field.fillStyle(0x6da95f, 0.88);
        for (let i = 0; i < 34; i += 1) {
          field.fillCircle(34 + i * 34, 676 - (i % 4) * 8, 12);
        }

        const roads = this.add.graphics();
        roads.lineStyle(48, 0xbe9f63, 1);
        roads.beginPath();
        roads.moveTo(68, 350);
        roads.lineTo(1052, 350);
        roads.moveTo(560, 58);
        roads.lineTo(560, 642);
        roads.strokePath();
        roads.lineStyle(38, 0xd8c083, 1);
        roads.beginPath();
        roads.moveTo(68, 350);
        roads.lineTo(1052, 350);
        roads.moveTo(560, 58);
        roads.lineTo(560, 642);
        roads.strokePath();
        roads.lineStyle(4, 0xf2e7bc, 0.72);
        roads.beginPath();
        for (let x = 92; x < 1018; x += 46) {
          roads.moveTo(x, 350);
          roads.lineTo(x + 20, 350);
        }
        for (let y = 82; y < 610; y += 42) {
          roads.moveTo(560, y);
          roads.lineTo(560, y + 18);
        }
        roads.strokePath();

        const water = this.add.graphics();
        water.lineStyle(30, 0x5f9fc7, 0.95);
        const riverPoints = [
          [0, 248],
          [90, 252],
          [190, 268],
          [300, 274],
          [410, 260],
          [540, 238],
          [700, 258],
          [860, 252],
          [1120, 236]
        ];
        for (let i = 0; i < riverPoints.length - 1; i += 1) {
          const [x1, y1] = riverPoints[i];
          const [x2, y2] = riverPoints[i + 1];
          water.lineBetween(x1, y1, x2, y2);
        }
        water.lineStyle(8, 0xb9e3ec, 0.72);
        for (let i = 1; i < riverPoints.length - 2; i += 2) {
          const [x1, y1] = riverPoints[i];
          const [x2, y2] = riverPoints[i + 1];
          water.lineBetween(x1 + 8, y1 - 8, x2 - 12, y2 - 8);
        }

        Object.entries(places).forEach(([id, place]) => {
          this.drawBuilding(id, place);
        });
      }

      drawBuilding(id, place) {
        const isRound = id === "plaza" || id === "garden";
        const shape = this.add.graphics();
        shape.fillStyle(0x2f4c35, 0.18);
        shape.fillEllipse(place.x + 10, place.y + place.h / 2 - 4, place.w * 0.92, 22);
        shape.fillStyle(place.color, 1);
        shape.lineStyle(3, 0x315036, 0.35);
        if (isRound) {
          shape.fillRoundedRect(place.x - place.w / 2, place.y - place.h / 2, place.w, place.h, 30);
          shape.strokeRoundedRect(place.x - place.w / 2, place.y - place.h / 2, place.w, place.h, 30);
          if (id === "plaza") {
            shape.fillStyle(0xd8c083, 1);
            shape.fillCircle(place.x, place.y, 44);
            shape.lineStyle(5, 0xf4e6af, 0.8);
            shape.strokeCircle(place.x, place.y, 32);
            shape.fillStyle(0x5e6a73, 1);
            shape.fillRoundedRect(place.x - 12, place.y - 62, 24, 74, 8);
            shape.fillStyle(0xf7f0c0, 1);
            shape.fillCircle(place.x, place.y - 66, 19);
            shape.lineStyle(3, 0x2f3e34, 0.75);
            shape.strokeCircle(place.x, place.y - 66, 19);
          } else {
            shape.fillStyle(0x5f9b52, 0.75);
            for (let i = 0; i < 7; i += 1) {
              shape.fillCircle(place.x - 78 + i * 26, place.y - 12 + (i % 2) * 22, 10);
            }
          }
        } else {
          const left = place.x - place.w / 2;
          const top = place.y - place.h / 2;
          shape.fillRoundedRect(left, top, place.w, place.h, 10);
          shape.strokeRoundedRect(left, top, place.w, place.h, 10);
          shape.fillStyle(buildingRoofColor(id), 1);
          shape.fillTriangle(left - 14, top + 18, place.x, top - 46, left + place.w + 14, top + 18);
          shape.lineStyle(3, 0x553b2a, 0.42);
          shape.strokeTriangle(left - 14, top + 18, place.x, top - 46, left + place.w + 14, top + 18);
          shape.fillStyle(0xfff7d7, 0.95);
          shape.fillRoundedRect(left + 20, top + 34, 34, 28, 6);
          shape.fillRoundedRect(left + place.w - 54, top + 34, 34, 28, 6);
          shape.fillStyle(0x5d4835, 0.95);
          shape.fillRoundedRect(place.x - 16, top + place.h - 42, 32, 42, 7);
          shape.fillStyle(0xf8d36e, 1);
          shape.fillCircle(place.x + 8, top + place.h - 20, 3);
        }

        this.add.text(place.x, place.y - place.h / 2 - (isRound ? 22 : 58), placeIcon(id), {
          fontFamily: "Arial, sans-serif",
          fontSize: "25px",
          align: "center",
          color: "#173021",
          backgroundColor: "rgba(255, 255, 255, 0.72)",
          padding: { left: 7, right: 7, top: 3, bottom: 3 }
        }).setOrigin(0.5);

        this.add.text(place.x, place.y + place.h / 2 - 28, place.name, {
          fontFamily: "Arial, sans-serif",
          fontSize: "17px",
          fontStyle: "bold",
          color: "#173021",
          align: "center",
          backgroundColor: "rgba(255, 255, 255, 0.78)",
          padding: { left: 8, right: 8, top: 3, bottom: 3 }
        }).setOrigin(0.5);
      }

      createNpcs() {
        for (const npc of this.simState.npcs) {
          const destinationMarker = this.add.graphics().setDepth(22);
          const shadow = this.add.ellipse(npc.x, npc.y + 18, 32, 11, 0x173021, 0.24).setDepth(35);
          const leftLeg = this.add.rectangle(npc.x - 6, npc.y + 24, 7, 13, 0x2f3e34).setDepth(39);
          const rightLeg = this.add.rectangle(npc.x + 6, npc.y + 24, 7, 13, 0x2f3e34).setDepth(39);
          const body = this.add.rectangle(npc.x, npc.y + 8, 24, 28, npc.color).setStrokeStyle(3, 0xffffff).setDepth(40);
          body.setInteractive({ useHandCursor: true });
          body.setData("npcId", npc.id);
          const head = this.add.circle(npc.x, npc.y - 10, 13, 0xf7d2ab).setStrokeStyle(2, 0x5a3d2d, 0.55).setDepth(42);
          head.setInteractive({ useHandCursor: true });
          head.setData("npcId", npc.id);
          const hair = this.add.arc(npc.x, npc.y - 15, 13, 180, 360, false, npc.color, 0.95).setDepth(43);
          hair.setStrokeStyle(2, 0x403025, 0.5);
          const face = this.add.circle(npc.x + 5, npc.y - 9, 2.4, 0x3d2d24, 0.9).setDepth(44);
          const roleIcon = this.add.text(npc.x + 17, npc.y - 22, npcRoleIcon(npc), {
            fontFamily: "Arial, sans-serif",
            fontSize: "15px",
            color: "#173021",
            backgroundColor: "rgba(255, 255, 255, 0.78)",
            padding: { left: 3, right: 3, top: 1, bottom: 1 }
          }).setOrigin(0.5).setDepth(50);
          roleIcon.setInteractive({ useHandCursor: true });
          roleIcon.setData("npcId", npc.id);
          const nameLabel = this.add.text(npc.x, npc.y - 34, npc.name, {
            fontFamily: "Arial, sans-serif",
            fontSize: "15px",
            fontStyle: "bold",
            color: "#173021",
            backgroundColor: "rgba(255, 255, 255, 0.72)",
            padding: { left: 6, right: 6, top: 2, bottom: 2 }
          }).setOrigin(0.5).setDepth(52);
          const bubble = this.add.text(npc.x, npc.y - 66, "", {
            fontFamily: "Arial, sans-serif",
            fontSize: "14px",
            color: "#173021",
            backgroundColor: "rgba(255, 255, 255, 0.92)",
            padding: { left: 8, right: 8, top: 5, bottom: 5 },
            wordWrap: { width: 210 }
          }).setOrigin(0.5, 1).setVisible(false).setDepth(60);
          npc.sprite = body;
          npc.bodySprite = body;
          npc.headSprite = head;
          npc.hairSprite = hair;
          npc.faceSprite = face;
          npc.leftLegSprite = leftLeg;
          npc.rightLegSprite = rightLeg;
          npc.roleIcon = roleIcon;
          npc.shadow = shadow;
          npc.nameLabel = nameLabel;
          npc.bubble = bubble;
          npc.destinationMarker = destinationMarker;
        }
      }

      updateNpcSprites(time) {
        const selected = getNpc(this.simState, this.simState.selectedId);
        for (const npc of this.simState.npcs) {
          const bob = Math.sin(time / 260 + npc.x * 0.04) * 1.3;
          const walking = Math.hypot(npc.target.x - npc.x, npc.target.y - npc.y) > 5;
          const sway = walking ? Math.sin(time / 120 + npc.x * 0.03) * 3 : 0;
          const step = walking ? Math.sin(time / 95 + npc.x * 0.02) * 4 : 0;
          const facing = npc.target.x >= npc.x ? 1 : -1;
          npc.shadow.setPosition(npc.x, npc.y + 18);
          npc.leftLegSprite.setPosition(npc.x - 6, npc.y + 23 + Math.max(0, step * 0.25));
          npc.rightLegSprite.setPosition(npc.x + 6, npc.y + 23 + Math.max(0, -step * 0.25));
          npc.leftLegSprite.setRotation(walking ? step * 0.018 : 0);
          npc.rightLegSprite.setRotation(walking ? -step * 0.018 : 0);
          npc.bodySprite.setPosition(npc.x, npc.y + 8 + bob * 0.45);
          npc.bodySprite.setRotation(sway * 0.01);
          npc.headSprite.setPosition(npc.x + sway * 0.22, npc.y - 10 + bob);
          npc.hairSprite.setPosition(npc.x + sway * 0.22, npc.y - 15 + bob);
          npc.faceSprite.setPosition(npc.x + facing * 5 + sway * 0.15, npc.y - 9 + bob);
          npc.roleIcon.setPosition(npc.x + 18, npc.y - 24 + bob);
          npc.nameLabel.setPosition(npc.x, npc.y - 42 + bob);
          npc.bubble.setPosition(npc.x, npc.y - 66 + bob);
          const ambientBubble = selected && selected.id !== npc.id && Math.hypot(selected.x - npc.x, selected.y - npc.y) < 118
            ? `${npc.mood} · ${compactText(npc.currentAction, 12)}`
            : "";
          const bubbleText = time < npc.bubbleUntil && npc.bubbleText ? npc.bubbleText : ambientBubble;
          npc.bubble.setText(bubbleText);
          npc.bubble.setVisible(Boolean(bubbleText));
          this.drawDestinationMarker(npc, selected && selected.id === npc.id, time);
        }
        if (selected) {
          this.selectionRing.setPosition(selected.x, selected.y + 4).setVisible(true);
        } else {
          this.selectionRing.setVisible(false);
        }
      }

      drawDestinationMarker(npc, isSelected, time) {
        if (!npc.destinationMarker) return;
        const marker = npc.destinationMarker;
        marker.clear();
        const distance = Math.hypot(npc.target.x - npc.x, npc.target.y - npc.y);
        if (distance < 16 && !isSelected) return;
        const pulse = 1 + Math.sin(time / 220) * 0.12;
        marker.lineStyle(isSelected ? 4 : 2, 0xffffff, isSelected ? 0.84 : 0.52);
        marker.strokeCircle(npc.target.x, npc.target.y, 15 * pulse);
        marker.lineStyle(isSelected ? 3 : 2, isSelected ? 0x2f6b25 : 0xf7e27b, isSelected ? 0.86 : 0.62);
        marker.strokeCircle(npc.target.x, npc.target.y, 11 * pulse);
        marker.fillStyle(isSelected ? 0x2f6b25 : 0xf7e27b, isSelected ? 0.92 : 0.78);
        marker.fillTriangle(npc.target.x, npc.target.y - 23, npc.target.x - 7, npc.target.y - 9, npc.target.x + 7, npc.target.y - 9);
      }

      drawRelations() {
        const state = this.simState;
        const selected = getNpc(state, state.selectedId);
        this.relationGraphics.clear();
        if (!selected) return;
        this.drawDashedLine(selected.x, selected.y, selected.target.x, selected.target.y, 18, 9, 6, 0xffffff, 0.42);
        this.drawDashedLine(selected.x, selected.y, selected.target.x, selected.target.y, 18, 9, 3, 0x2f6b25, 0.78);
        const angle = Math.atan2(selected.target.y - selected.y, selected.target.x - selected.x);
        const arrowX = selected.target.x - Math.cos(angle) * 18;
        const arrowY = selected.target.y - Math.sin(angle) * 18;
        this.relationGraphics.fillStyle(0x2f6b25, 0.82);
        this.relationGraphics.fillTriangle(
          selected.target.x,
          selected.target.y,
          arrowX + Math.cos(angle + 2.55) * 10,
          arrowY + Math.sin(angle + 2.55) * 10,
          arrowX + Math.cos(angle - 2.55) * 10,
          arrowY + Math.sin(angle - 2.55) * 10
        );
        Object.entries(state.relationships[selected.id]).forEach(([otherId, score]) => {
          const other = getNpc(state, otherId);
          const distance = Math.hypot(selected.x - other.x, selected.y - other.y);
          if (score < 55 && distance > 145) return;
          this.relationGraphics.lineStyle(score > 75 ? 4 : 2, score > 75 ? 0xd66b46 : 0x4f86c6, distance < 145 ? 0.55 : 0.28);
          this.relationGraphics.beginPath();
          this.relationGraphics.moveTo(selected.x, selected.y);
          this.relationGraphics.lineTo(other.x, other.y);
          this.relationGraphics.strokePath();
        });
      }

      drawDashedLine(x1, y1, x2, y2, dash, gap, width, color, alpha) {
        const distance = Math.hypot(x2 - x1, y2 - y1);
        if (distance < 2) return;
        const dx = (x2 - x1) / distance;
        const dy = (y2 - y1) / distance;
        this.relationGraphics.lineStyle(width, color, alpha);
        for (let traveled = 0; traveled < distance; traveled += dash + gap) {
          const start = traveled;
          const end = Math.min(traveled + dash, distance);
          this.relationGraphics.beginPath();
          this.relationGraphics.moveTo(x1 + dx * start, y1 + dy * start);
          this.relationGraphics.lineTo(x1 + dx * end, y1 + dy * end);
          this.relationGraphics.strokePath();
        }
      }
    };
  }

  function updateNpcSchedules(state) {
    const now = sceneTimeNow();
    for (const npc of state.npcs) {
      if (npc.targetLockedUntil && now < npc.targetLockedUntil) {
        continue;
      }
      const slot = scheduleFor(npc, state.minutes);
      const place = places[slot.place];
      npc.currentAction = slot.action;
      npc.target = {
        x: place.x + offsetFor(npc.id, 32),
        y: place.y + offsetFor(`${npc.id}-${slot.place}`, 28),
        place: slot.place
      };
    }
  }

  function offsetFor(seed, amount) {
    let total = 0;
    for (let i = 0; i < seed.length; i += 1) {
      total += seed.charCodeAt(i) * (i + 7);
    }
    return ((total % (amount * 2)) - amount);
  }

  function moveNpcs(state, delta) {
    const step = 0.075 * delta;
    for (const npc of state.npcs) {
      const dx = npc.target.x - npc.x;
      const dy = npc.target.y - npc.y;
      const distance = Math.hypot(dx, dy);
      if (distance > 3) {
        npc.x += (dx / distance) * Math.min(step, distance);
        npc.y += (dy / distance) * Math.min(step, distance);
      }
    }
  }

  async function runTownEvent(state, time) {
    const pair = pickEventPair(state);
    if (!pair) return;
    const [a, b] = pair;
    const place = nearestPlace(a, b);
    const relation = state.relationships[a.id][b.id];
    const hour = hourOf(state.minutes);
    const shopOwner = [a, b].find((npc) => npc.shop && npc.shop.place === place && hour >= npc.shop.openFrom && hour < npc.shop.openTo);
    const buyer = shopOwner ? (shopOwner.id === a.id ? b : a) : null;
    const marketActive = time < state.marketModeUntil;
    let kind = "chat";
    let delta = 5;
    let item = "";

    if (marketActive) {
      kind = "market";
      delta = 8;
    } else if (shopOwner && relation > -12) {
      kind = "shop";
      item = shopOwner.shop.goods;
      delta = 7;
    } else if (relation > 66 && a.personality.romance + b.personality.romance > 108) {
      kind = "romance";
      delta = 9;
    } else if (relation < 2 || a.personality.patience + b.personality.patience < 84) {
      kind = "argue";
      delta = -10;
    }

    const event = {
      kind,
      a,
      b,
      place,
      item,
      seed: state.eventCount + Math.round(state.minutes)
    };
    const line = await dialogueEngine.compose(event);
    setRelation(state, a.id, b.id, delta);
    a.mood = moodFor(kind, a);
    b.mood = moodFor(kind, b);
    a.bubbleText = shortBubble(kind, a, b);
    b.bubbleText = shortBubble(kind, b, a);
    a.bubbleUntil = time + 2400;
    b.bubbleUntil = time + 2400;

    const memory = memoryFor(kind, a, b, places[place].name, item);
    addMemory(a, memory.a);
    addMemory(b, memory.b);
    state.tension = tensionFor(state, kind);
    addLog(state, {
      kind,
      text: line,
      effect: `${a.name} 与 ${b.name} 的关系 ${delta > 0 ? "+" : ""}${delta}，现在是 ${relationLabel(state.relationships[a.id][b.id])}。`
    });
    refreshUi(state);
  }

  function pickEventPair(state) {
    const candidates = [];
    for (let i = 0; i < state.npcs.length; i += 1) {
      for (let j = i + 1; j < state.npcs.length; j += 1) {
        const a = state.npcs[i];
        const b = state.npcs[j];
        const distance = Math.hypot(a.x - b.x, a.y - b.y);
        if (distance < 210) {
          const rel = state.relationships[a.id][b.id];
          candidates.push({ a, b, score: 230 - distance + Math.abs(rel) * 0.35 });
        }
      }
    }
    if (!candidates.length) return [state.npcs[state.eventCount % state.npcs.length], state.npcs[(state.eventCount + 2) % state.npcs.length]];
    candidates.sort((left, right) => right.score - left.score);
    const choice = candidates[state.eventCount % Math.min(3, candidates.length)];
    return [choice.a, choice.b];
  }

  function nearestPlace(a, b) {
    const x = (a.x + b.x) / 2;
    const y = (a.y + b.y) / 2;
    let best = "plaza";
    let bestDistance = Number.POSITIVE_INFINITY;
    Object.entries(places).forEach(([id, place]) => {
      const distance = Math.hypot(place.x - x, place.y - y);
      if (distance < bestDistance) {
        best = id;
        bestDistance = distance;
      }
    });
    return best;
  }

  function moodFor(kind, npc) {
    if (kind === "argue") return npc.personality.patience < 50 ? "烦躁" : "克制";
    if (kind === "romance") return "心动";
    if (kind === "shop") return "满足";
    if (kind === "market") return "兴奋";
    return npc.personality.curiosity > 70 ? "好奇" : "放松";
  }

  function shortBubble(kind, self, other) {
    if (kind === "argue") return `${other.name}，这件事不对。`;
    if (kind === "romance") return "也许明天再见？";
    if (kind === "shop") return "今天这件很适合你。";
    if (kind === "market") return "市集来了，快看！";
    return `${other.name}，听我说。`;
  }

  function memoryFor(kind, a, b, placeName, item) {
    if (kind === "argue") {
      return {
        a: `${placeName} 的争执让 ${a.name} 对 ${b.name} 多了一点防备。`,
        b: `${b.name} 记得 ${a.name} 今天没有让步。`
      };
    }
    if (kind === "romance") {
      return {
        a: `${a.name} 记住了 ${b.name} 在 ${placeName} 的停顿。`,
        b: `${b.name} 觉得 ${a.name} 的语气和平时不太一样。`
      };
    }
    if (kind === "shop") {
      return {
        a: `${a.name} 今天把 ${item} 卖给了 ${b.name}。`,
        b: `${b.name} 记住了 ${a.name} 推荐的 ${item}。`
      };
    }
    if (kind === "market") {
      return {
        a: `${a.name} 在临时市集听见了 ${b.name} 的近况。`,
        b: `${b.name} 觉得今天的小镇比平时热闹。`
      };
    }
    return {
      a: `${a.name} 和 ${b.name} 在 ${placeName} 聊了一会儿。`,
      b: `${b.name} 记得 ${a.name} 提到的日程。`
    };
  }

  function tensionFor(state, kind) {
    if (kind === "argue") return "有摩擦";
    if (kind === "romance") return "暧昧";
    if (kind === "market") return "热闹";
    const all = [];
    Object.values(state.relationships).forEach((row) => {
      Object.values(row).forEach((score) => all.push(score));
    });
    const average = all.reduce((sum, score) => sum + score, 0) / all.length;
    if (average > 48) return "温暖";
    if (average < 8) return "紧绷";
    return "平稳";
  }

  function inferKindFromPrompt(prompt) {
    if (/吵|争|误会|偷|坏|冲突|生气|讨厌/.test(prompt)) return "argue";
    if (/喜欢|告白|花|约会|恋|心动|牵手/.test(prompt)) return "romance";
    if (/市集|开店|买|卖|订单|客人|交易/.test(prompt)) return "market";
    return "chat";
  }

  function deltaForKind(kind) {
    if (kind === "argue") return -12;
    if (kind === "romance") return 14;
    if (kind === "shop" || kind === "market") return 8;
    return 5;
  }

  function pickNpcIdsFromPrompt(prompt, state) {
    const picked = state.npcs.filter((npc) => prompt.includes(npc.name)).map((npc) => npc.id);
    if (picked.length >= 2) return picked.slice(0, 3);
    const selected = getNpc(state, state.selectedId) || state.npcs[0];
    if (!picked.includes(selected.id)) picked.unshift(selected.id);
    const relationRow = state.relationships[selected.id] || {};
    const next = Object.entries(relationRow)
      .sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]))
      .map(([id]) => id)
      .find((id) => !picked.includes(id));
    if (next) picked.push(next);
    return picked.slice(0, 3);
  }

  function inferPlaceFromPrompt(prompt, npcIds, state) {
    const matched = Object.entries(places).find(([, place]) => prompt.includes(place.name));
    if (matched) return matched[0];
    if (/花|菜园|苗/.test(prompt)) return prompt.includes("花店") ? "florist" : "garden";
    if (/书|图书|记录|日记/.test(prompt)) return "library";
    if (/咖啡|杯|晚餐/.test(prompt)) return "cafe";
    if (/修|机器|水泵|齿轮/.test(prompt)) return "workshop";
    if (/面包|蜂蜜|烤/.test(prompt)) return "bakery";
    if (/广场|市集|钟楼|买|卖/.test(prompt)) return "plaza";
    const first = getNpc(state, npcIds[0]);
    return first?.target?.place || first?.home || "plaza";
  }

  function localLogText(prompt, kind, npcIds, placeId, state) {
    const names = npcIds.map((id) => getNpc(state, id)?.name).filter(Boolean).join("和");
    const placeName = places[placeId]?.name || "小镇";
    if (kind === "argue") return `${names}在${placeName}因为“${compactText(prompt, 24)}”起了争执。`;
    if (kind === "romance") return `${names}在${placeName}把“${compactText(prompt, 24)}”变成了心动记忆。`;
    if (kind === "market") return `${names}把“${compactText(prompt, 24)}”带进了今天的市集。`;
    return `${names}在${placeName}经历了你安排的剧情：${compactText(prompt, 32)}。`;
  }

  function effectTextFor(kind, delta) {
    const sign = delta > 0 ? "+" : "";
    if (kind === "argue") return `关系 ${sign}${delta}，相关 NPC 会记住这次摩擦。`;
    if (kind === "romance") return `关系 ${sign}${delta}，心动和好感记忆被写入。`;
    if (kind === "market" || kind === "shop") return `关系 ${sign}${delta}，小镇经济事件被写入。`;
    return `关系 ${sign}${delta}，新记忆已加入检查器。`;
  }

  function createLocalDirectorPlan(prompt, state) {
    const kind = inferKindFromPrompt(prompt);
    const npcIds = pickNpcIdsFromPrompt(prompt, state);
    const place = inferPlaceFromPrompt(prompt, npcIds, state);
    const relationDelta = deltaForKind(kind);
    const memories = {};
    const moods = {};
    npcIds.forEach((id) => {
      const npc = getNpc(state, id);
      if (!npc) return;
      moods[id] = moodFor(kind, npc);
      memories[id] = `${npc.name} 记住了导演安排的事件：${compactText(prompt, 48)}。`;
    });
    return {
      kind,
      npcIds,
      place,
      relationDelta,
      moods,
      memories,
      logText: localLogText(prompt, kind, npcIds, place, state),
      effectText: effectTextFor(kind, relationDelta)
    };
  }

  async function applyDirectorPrompt(state, prompt) {
    const text = compactText(prompt, 140);
    setDirectorStatus("", false);
    if (!text) {
      setDirectorStatus("先写一句剧情，例如：让莫青丢了一束花，贝南帮她找回来。", true);
      ui.directorPrompt?.focus();
      return;
    }
    ui.directorBtn.disabled = true;
    ui.directorStatus.classList.add("is-working");
    ui.directorStatus.classList.remove("is-error");
    ui.directorStatus.textContent = llmReadyForRequest()
      ? "正在调用 LLM 生成结构化事件..."
      : "未启用 LLM，正在使用本地导演规则...";
    try {
      let plan = createLocalDirectorPlan(text, state);
      let usedFallback = !llmReadyForRequest();
      let fallbackReason = isLlmCoolingDown() ? dialogueEngine.cooldownReason : "";
      if (llmReadyForRequest()) {
        try {
          plan = await requestDirectorPlan(text, state);
        } catch (error) {
          noteLlmFailure(error);
          usedFallback = true;
          fallbackReason = isRateLimitError(error) ? "LLM 请求过多，本次已用本地规则生成。" : `LLM 暂不可用，本次已用本地规则生成：${error.message}`;
        }
      }
      applyDirectorPlan(state, normalizeDirectorPlan(plan, state, text), text);
      ui.directorPrompt.value = "";
      setDirectorStatus(usedFallback && fallbackReason ? `${fallbackReason} 事件已写入。` : "事件已写入：记忆、关系、心情和画布位置都已更新。", false);
    } catch (error) {
      setDirectorStatus(`生成失败：${error.message}`, true);
    } finally {
      ui.directorBtn.disabled = false;
      ui.directorStatus.classList.remove("is-working");
    }
  }

  function setDirectorStatus(text, isError) {
    if (!ui.directorStatus) return;
    ui.directorStatus.classList.toggle("is-error", Boolean(isError));
    if (text) ui.directorStatus.textContent = text;
  }

  function applyDirectorPlan(state, plan, prompt) {
    const npcIds = (plan.npcIds.length ? plan.npcIds : pickNpcIdsFromPrompt(prompt, state)).filter((id) => getNpc(state, id));
    if (!npcIds.length) return;
    const placeId = places[plan.place] ? plan.place : "plaza";
    const placeName = places[placeId].name;
    const relationDelta = safeInteger(plan.relationDelta, 0, -30, 30);
    const now = sceneTimeNow();
    if (npcIds.length >= 2 && relationDelta !== 0) {
      setRelation(state, npcIds[0], npcIds[1], relationDelta);
    }
    npcIds.forEach((id, index) => {
      const npc = getNpc(state, id);
      if (!npc) return;
      npc.mood = compactText(plan.moods[id] || moodFor(plan.kind, npc), 10);
      setNpcTarget(npc, placeId, index, 11000, `参与导演事件：${compactText(prompt, 18)}`);
      npc.bubbleText = compactText(plan.memories[id] || prompt, 28);
      npc.bubbleUntil = now + 3200;
      addMemory(npc, plan.memories[id] || `${npc.name} 在 ${placeName} 经历了导演事件：${compactText(prompt, 46)}。`);
    });
    state.selectedId = npcIds[0];
    state.tension = tensionFor(state, plan.kind);
    addLog(state, {
      kind: plan.kind,
      text: plan.logText || localLogText(prompt, plan.kind, npcIds, placeId, state),
      effect: plan.effectText || effectTextFor(plan.kind, relationDelta)
    });
    refreshUi(state);
  }

  function pushOpeningEvents(state) {
    if (state.openingLogged) return;
    state.openingLogged = true;
    addLog(state, {
      kind: "system",
      text: "小镇启动：NPC 会按日程移动，并在靠近时触发社交或开店事件。",
      effect: "点击角色可以查看记忆、性格和关系。"
    });
  }

  function setupUi(state) {
    if (ui.ready) {
      refreshUi(state);
      return;
    }
    ui.ready = true;
    ui.clockText = document.getElementById("clockText");
    ui.tensionText = document.getElementById("tensionText");
    ui.llmModeText = document.getElementById("llmModeText");
    ui.pauseBtn = document.getElementById("pauseBtn");
    ui.stepBtn = document.getElementById("stepBtn");
    ui.marketBtn = document.getElementById("marketBtn");
    ui.settingsBtn = document.getElementById("settingsBtn");
    ui.settingsOverlay = document.getElementById("settingsOverlay");
    ui.settingsPanel = document.getElementById("settingsPanel");
    ui.closeSettingsBtn = document.getElementById("closeSettingsBtn");
    ui.llmSettingsForm = document.getElementById("llmSettingsForm");
    ui.llmEndpoint = document.getElementById("llmEndpoint");
    ui.llmApiKey = document.getElementById("llmApiKey");
    ui.llmModel = document.getElementById("llmModel");
    ui.llmTemperature = document.getElementById("llmTemperature");
    ui.llmEnabled = document.getElementById("llmEnabled");
    ui.llmStatusText = document.getElementById("llmStatusText");
    ui.testLlmBtn = document.getElementById("testLlmBtn");
    ui.clearLlmBtn = document.getElementById("clearLlmBtn");
    ui.directorForm = document.getElementById("directorForm");
    ui.directorPrompt = document.getElementById("directorPrompt");
    ui.directorBtn = document.getElementById("directorBtn");
    ui.directorStatus = document.getElementById("directorStatus");
    ui.speedSelect = document.getElementById("speedSelect");
    ui.npcSelect = document.getElementById("npcSelect");
    ui.npcRoster = document.getElementById("npcRoster");
    ui.npcTotal = document.getElementById("npcTotal");
    ui.npcName = document.getElementById("npcName");
    ui.npcRole = document.getElementById("npcRole");
    ui.npcStatus = document.getElementById("npcStatus");
    ui.npcAvatar = document.getElementById("npcAvatar");
    ui.traitsList = document.getElementById("traitsList");
    ui.scheduleText = document.getElementById("scheduleText");
    ui.memoryList = document.getElementById("memoryList");
    ui.relationshipList = document.getElementById("relationshipList");
    ui.storyChain = document.getElementById("storyChain");
    ui.storyTimeline = document.getElementById("storyTimeline");
    ui.newspaperBtn = document.getElementById("newspaperBtn");
    ui.newspaperPanel = document.getElementById("newspaperPanel");
    ui.eventLog = document.getElementById("eventLog");
    ui.eventCount = document.getElementById("eventCount");
    const required = [
      ui.clockText,
      ui.tensionText,
      ui.llmModeText,
      ui.pauseBtn,
      ui.stepBtn,
      ui.marketBtn,
      ui.settingsBtn,
      ui.settingsOverlay,
      ui.settingsPanel,
      ui.closeSettingsBtn,
      ui.llmSettingsForm,
      ui.directorForm,
      ui.directorPrompt,
      ui.directorBtn,
      ui.directorStatus,
      ui.npcSelect,
      ui.npcRoster,
      ui.storyChain,
      ui.storyTimeline,
      ui.newspaperBtn,
      ui.newspaperPanel,
      ui.eventLog
    ];
    if (required.some((node) => !node)) {
      throw new Error("页面 DOM 不完整，无法绑定控制按钮。请刷新页面或检查 index.html。");
    }

    ui.pauseBtn.addEventListener("click", () => {
      state.paused = !state.paused;
      ui.pauseBtn.textContent = state.paused ? "继续模拟" : "暂停模拟";
      refreshUi(state);
    });
    ui.stepBtn.addEventListener("click", () => {
      runTownEvent(state, sceneRef ? sceneRef.time.now : window.performance.now());
    });
    ui.marketBtn.addEventListener("click", () => {
      applyScenario(state, "market");
    });
    ui.newspaperBtn.addEventListener("click", () => {
      renderNewspaper(state);
    });
    ui.directorForm.addEventListener("submit", (event) => {
      event.preventDefault();
      applyDirectorPrompt(state, ui.directorPrompt.value);
    });
    ui.settingsBtn.addEventListener("click", () => {
      openSettingsPanel();
    });
    ui.closeSettingsBtn.addEventListener("click", () => {
      closeSettingsPanel();
    });
    ui.settingsOverlay.addEventListener("click", () => {
      closeSettingsPanel();
    });
    ui.llmSettingsForm.addEventListener("submit", (event) => {
      event.preventDefault();
      const config = readSettingsForm();
      persistLlmConfig(config);
      applyLlmConfig(config);
      addLog(state, {
        kind: "system",
        text: config.enabled ? `LLM 已启用：${config.model}` : "LLM 已关闭，继续使用本地模拟。",
        effect: "新事件会使用当前生成配置。"
      });
      closeSettingsPanel();
      refreshUi(state);
    });
    ui.clearLlmBtn.addEventListener("click", () => {
      try {
        window.localStorage.removeItem(LLM_STORAGE_KEY);
      } catch (_error) {
        // Ignore storage failures; the in-memory config is still cleared below.
      }
      applyLlmConfig({ enabled: false, endpoint: "", apiKey: "", model: "gpt-4o-mini", temperature: 0.7 });
      syncSettingsForm();
      addLog(state, {
        kind: "system",
        text: "LLM 配置已清除。",
        effect: "事件台词已恢复为本地模拟。"
      });
      refreshUi(state);
    });
    ui.testLlmBtn.addEventListener("click", async () => {
      const config = readSettingsForm();
      ui.testLlmBtn.disabled = true;
      ui.llmStatusText.textContent = "正在测试连接...";
      try {
        const sample = await requestLlmDialogue({ ...config, enabled: true }, {
          kind: "chat",
          a: state.npcs[0],
          b: state.npcs[1],
          place: "plaza",
          item: "",
          seed: 1
        });
        ui.llmStatusText.textContent = `连接成功：${sample}`;
      } catch (error) {
        ui.llmStatusText.textContent = `连接失败：${error.message}`;
      } finally {
        ui.testLlmBtn.disabled = false;
      }
    });
    ui.speedSelect.addEventListener("change", () => {
      state.speed = Number(ui.speedSelect.value);
    });
    ui.npcSelect.innerHTML = state.npcs.map((npc) => `<option value="${npc.id}">${npc.name}</option>`).join("");
    ui.npcSelect.addEventListener("change", () => selectNpc(ui.npcSelect.value));
    ui.npcTotal.textContent = String(state.npcs.length);
    renderRoster(state);
    applyLlmConfig(loadLlmConfig());
    syncSettingsForm();
    document.querySelectorAll(".scenario-button").forEach((button) => {
      button.addEventListener("click", () => {
        document.querySelectorAll(".scenario-button").forEach((item) => item.classList.remove("active"));
        button.classList.add("active");
        applyScenario(state, button.dataset.scenario);
      });
    });
  }

  function openSettingsPanel() {
    syncSettingsForm();
    ui.settingsOverlay.hidden = false;
    ui.settingsPanel.classList.add("open");
    ui.settingsPanel.setAttribute("aria-hidden", "false");
    ui.llmEndpoint.focus();
  }

  function closeSettingsPanel() {
    ui.settingsPanel.classList.remove("open");
    ui.settingsPanel.setAttribute("aria-hidden", "true");
    window.setTimeout(() => {
      if (!ui.settingsPanel.classList.contains("open")) {
        ui.settingsOverlay.hidden = true;
      }
    }, 180);
  }

  function readSettingsForm() {
    return {
      enabled: ui.llmEnabled.checked,
      endpoint: ui.llmEndpoint.value.trim(),
      apiKey: ui.llmApiKey.value.trim(),
      model: ui.llmModel.value.trim() || "gpt-4o-mini",
      temperature: clamp(Number(ui.llmTemperature.value || 0.7), 0, 1.5)
    };
  }

  function syncSettingsForm() {
    if (!ui.llmEndpoint) return;
    ui.llmEndpoint.value = dialogueEngine.endpoint;
    ui.llmApiKey.value = dialogueEngine.apiKey;
    ui.llmModel.value = dialogueEngine.model;
    ui.llmTemperature.value = String(dialogueEngine.temperature);
    ui.llmEnabled.checked = dialogueEngine.enabled;
    updateLlmUi();
  }

  function updateLlmUi() {
    if (!ui.llmModeText) return;
    const hasConfig = Boolean(dialogueEngine.endpoint && dialogueEngine.apiKey);
    if (dialogueEngine.enabled && hasConfig && isLlmCoolingDown()) {
      ui.llmModeText.textContent = "本地兜底";
      ui.llmStatusText.textContent = `${dialogueEngine.cooldownReason}。冷却结束后会继续尝试 ${dialogueEngine.model}。`;
    } else if (dialogueEngine.enabled && hasConfig) {
      ui.llmModeText.textContent = dialogueEngine.model || "已启用";
      ui.llmStatusText.textContent = `当前启用 ${dialogueEngine.model}，事件会请求 ${normalizeEndpoint(dialogueEngine.endpoint)}。`;
    } else if (dialogueEngine.enabled && !hasConfig) {
      ui.llmModeText.textContent = "待配置";
      ui.llmStatusText.textContent = "已勾选启用，但还缺接口 URL 或 API Key。";
    } else {
      ui.llmModeText.textContent = "本地模拟";
      ui.llmStatusText.textContent = "当前使用本地模拟。保存后，新事件会优先调用你的 LLM 接口。";
    }
  }

  function selectNpc(id) {
    const state = sceneRef ? sceneRef.simState : bootState;
    state.selectedId = id;
    refreshUi(state);
  }

  function refreshUi(state) {
    const npc = getNpc(state, state.selectedId);
    if (!npc || !ui.npcName) return;
    ui.npcSelect.value = npc.id;
    ui.npcName.textContent = npc.name;
    ui.npcRole.textContent = `${npc.role}，${npc.traits.join("、")}。`;
    ui.npcStatus.textContent = `当前心情：${npc.mood}。正在${npc.currentAction}。`;
    ui.npcAvatar.style.background = `#${npc.color.toString(16).padStart(6, "0")}`;
    const slot = scheduleFor(npc, state.minutes);
    ui.scheduleText.textContent = `${places[slot.place].name}：${slot.action}。`;
    ui.traitsList.innerHTML = npc.traits.map((trait) => `<span class="pill">${escapeHtml(trait)}</span>`).join("");
    ui.memoryList.innerHTML = npc.memory.map((memory) => `<li>${escapeHtml(memory)}</li>`).join("");
    renderRelationships(state, npc);
    renderRoster(state);
    renderStoryTimeline(state);
    renderLog(state);
  }

  function renderRoster(state) {
    if (!ui.npcRoster) return;
    ui.npcRoster.innerHTML = state.npcs
      .map((npc) => {
        const active = npc.id === state.selectedId ? " active" : "";
        const color = `#${npc.color.toString(16).padStart(6, "0")}`;
        const slot = scheduleFor(npc, state.minutes);
        return `
          <button class="npc-card${active}" type="button" data-npc-id="${npc.id}" aria-pressed="${npc.id === state.selectedId}">
            <span class="npc-dot" style="background:${color}"></span>
            <span>
              <strong>${escapeHtml(npc.name)}</strong>
              <span>${escapeHtml(npc.role)} · ${escapeHtml(places[slot.place].name)}</span>
            </span>
          </button>
        `;
      })
      .join("");
    ui.npcRoster.querySelectorAll(".npc-card").forEach((button) => {
      button.addEventListener("click", () => selectNpc(button.dataset.npcId));
    });
  }

  function applyScenario(state, scenario) {
    if (scenario === "market") {
      state.marketModeUntil = sceneRef ? sceneRef.time.now + 14000 : 0;
      state.tension = "热闹";
      state.npcs.forEach((npc, index) => {
        setNpcTarget(npc, index % 2 === 0 ? "plaza" : "cafe", index, 14000, "参加临时市集");
      });
      addLog(state, {
        kind: "market",
        text: "你触发了临时市集，镇民会靠近广场和小店。",
        effect: "接下来几次相遇更容易形成正向记忆。"
      });
    } else if (scenario === "conflict") {
      const qiao = getNpc(state, "qiao");
      const yan = getNpc(state, "yan");
      if (qiao && yan) {
        setRelation(state, qiao.id, yan.id, -24);
        setNpcTarget(qiao, "plaza", 0, 12000, "解释旧水泵维修记录");
        setNpcTarget(yan, "plaza", 1, 12000, "核对旧水泵维修记录");
      }
      state.tension = "有摩擦";
      addLog(state, {
        kind: "argue",
        text: "你安排乔石和颜书在钟楼广场碰面，他们对旧水泵维修记录有不同说法。",
        effect: "关系被压低，下一次事件更可能是争执。"
      });
    } else if (scenario === "romance") {
      const mo = getNpc(state, "mo");
      const bei = getNpc(state, "bei");
      if (mo && bei) {
        setRelation(state, mo.id, bei.id, 28);
        setNpcTarget(mo, "garden", 0, 12000, "整理一束没有送出的花");
        setNpcTarget(bei, "garden", 1, 12000, "画公共菜园里的花束");
      }
      state.tension = "暧昧";
      addLog(state, {
        kind: "romance",
        text: "你让莫青和贝南在公共菜园相遇，花束和速写本成了新话题。",
        effect: "好感被抬高，下一次相遇更可能出现心动事件。"
      });
    } else {
      releaseNpcTargets(state);
      state.tension = "平稳";
      addLog(state, {
        kind: "system",
        text: "日常巡游已恢复，NPC 会重新按照自己的日程行动。",
        effect: "适合观察自然涌现的聊天、交易和关系变化。"
      });
    }
    refreshUi(state);
  }

  function renderRelationships(state, npc) {
    ui.relationshipList.innerHTML = Object.entries(state.relationships[npc.id])
      .sort((a, b) => b[1] - a[1])
      .map(([id, score]) => {
        const other = getNpc(state, id);
        const width = clamp(((score + 60) / 160) * 100, 0, 100);
        const kind = relationKind(score);
        return `
          <div class="relationship-row">
            <span>${escapeHtml(other.name)}</span>
            <span class="meter" aria-label="${escapeHtml(other.name)} 关系值 ${score}">
              <span class="meter-fill ${kind}" style="width:${width}%"></span>
            </span>
            <strong>${score}</strong>
          </div>
        `;
      })
      .join("");
  }

  function renderLog(state) {
    if (!ui.eventLog) return;
    ui.eventCount.textContent = String(state.eventCount);
    ui.eventLog.innerHTML = state.log
      .map((event) => `
        <li>
          <span class="event-kind">${escapeHtml(kindLabel(event.kind))}</span>${escapeHtml(event.text)}
          <span class="event-time">${escapeHtml(event.time)} · ${escapeHtml(event.effect)}</span>
        </li>
      `)
      .join("");
  }

  function renderStoryTimeline(state) {
    if (!ui.storyTimeline) return;
    const story = state.story || [];
    if (!story.length) {
      ui.storyChain.textContent = "今天还没有形成故事链。";
      ui.storyTimeline.innerHTML = `
        <li class="story-empty">
          <strong>暂无可回放事件</strong>
          推进事件或输入导演剧情后，时间轴会自动串起当天故事。
        </li>
      `;
      return;
    }
    ui.storyChain.textContent = story.slice(-5).map((event) => `${event.time} ${storyHeadline(event)}`).join(" → ");
    ui.storyTimeline.innerHTML = story
      .map((event) => `
        <li>
          <span class="story-time">${escapeHtml(event.time)}</span>
          <span class="story-text">
            ${escapeHtml(storyHeadline(event))}
            <span class="story-effect">${escapeHtml(event.effect || kindLabel(event.kind))}</span>
          </span>
        </li>
      `)
      .join("");
  }

  function storyHeadline(event) {
    return compactText(event.text || kindLabel(event.kind), 62);
  }

  function renderNewspaper(state) {
    if (!ui.newspaperPanel) return;
    const story = state.story || [];
    ui.newspaperPanel.hidden = false;
    if (!story.length) {
      ui.newspaperPanel.innerHTML = `
        <h4>小镇日报</h4>
        <p>今天还没有足够事件。先推进事件，或用导演事件写入一段剧情。</p>
      `;
      return;
    }
    const important = story.slice(-6);
    const kinds = important.reduce((counts, event) => {
      counts[event.kind] = (counts[event.kind] || 0) + 1;
      return counts;
    }, {});
    const mood = newspaperMood(kinds);
    ui.newspaperPanel.innerHTML = `
      <h4>${formatTime(state.minutes)} 小镇日报</h4>
      <p>${escapeHtml(mood)} 今日共记录 ${story.length} 件故事事件，最新焦点是：${escapeHtml(storyHeadline(important[important.length - 1]))}</p>
      <ol>
        ${important.map((event) => `<li><strong>${escapeHtml(event.time)}</strong> ${escapeHtml(storyHeadline(event))}</li>`).join("")}
      </ol>
    `;
    addLog(state, {
      kind: "system",
      text: "小镇日报已生成。",
      effect: `已汇总 ${important.length} 条当天故事事件。`
    });
  }

  function newspaperMood(kinds) {
    if ((kinds.argue || 0) >= 2) return "今日镇上有些紧绷，几次摩擦成了居民议论的中心。";
    if ((kinds.romance || 0) >= 1) return "今日镇上气氛柔和，有人把普通相遇记成了心动。";
    if ((kinds.market || 0) + (kinds.shop || 0) >= 2) return "今日镇上热闹，店铺和市集带动了不少新关系。";
    return "今日镇上平稳，日常相遇慢慢累积成新的记忆。";
  }

  function kindLabel(kind) {
    const labels = {
      system: "系统",
      chat: "聊天",
      argue: "争执",
      romance: "心动",
      shop: "开店",
      market: "市集"
    };
    return labels[kind] || "事件";
  }

  function startGameWhenReady() {
    try {
      setupUi(bootState);
      pushOpeningEvents(bootState);
      refreshUi(bootState);
    } catch (error) {
      const fallback = document.getElementById("canvasFallback");
      if (fallback) {
        fallback.hidden = false;
        fallback.textContent = `界面启动失败：${error.message}`;
      }
      return;
    }
    const fallback = document.getElementById("canvasFallback");
    const startedAt = window.performance.now();
    const timer = window.setInterval(() => {
      if (window.Phaser) {
        window.clearInterval(timer);
        const config = {
          type: Phaser.AUTO,
          parent: "game",
          width: WORLD_WIDTH,
          height: WORLD_HEIGHT,
          backgroundColor: "#bedda1",
          scale: {
            mode: Phaser.Scale.FIT,
            autoCenter: Phaser.Scale.CENTER_BOTH
          },
          scene: createTownSceneClass(window.Phaser)
        };
        try {
          new window.Phaser.Game(config);
        } catch (error) {
          fallback.hidden = false;
          fallback.textContent = `Phaser 启动失败：${error.message}`;
          addLog(bootState, {
            kind: "system",
            text: `Phaser 启动失败：${error.message}`,
            effect: "左侧 NPC 选择和右侧状态仍可用，便于先检查模拟数据。"
          });
          refreshUi(bootState);
        }
      } else if (window.performance.now() - startedAt > PHASER_CDN_TIMEOUT) {
        window.clearInterval(timer);
        fallback.hidden = false;
      }
    }, 80);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", startGameWhenReady);
  } else {
    startGameWhenReady();
  }

  window.addEventListener("error", (event) => {
    if (!ui.ready) return;
    const state = sceneRef ? sceneRef.simState : bootState;
    addLog(state, {
      kind: "system",
      text: `运行时错误：${event.message}`,
      effect: "按钮控制仍会尽量保持可用，请把这条错误反馈给开发者。"
    });
    refreshUi(state);
  });
})();
