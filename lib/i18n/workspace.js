// Translate extension-owned DOM without rebuilding controls or losing their state.
// The English source is retained for language switches and restored when a node
// leaves the page, so a detached panel can safely be reused in any language.
import {localizePlaystyle} from "./playstyle.js";

const ATTRIBUTES = ["title", "aria-label", "placeholder", "alt", "aria-description"];
const EXCLUDED = '#settings, .board-cpick, .archive-match > strong, [translate="no"], script, style, option:not([value])';
const PLAYSTYLE = '.profile-shell, .profile-board, .profile-board-caption, .profile-game-chrome, .pv-outside';
const sources = new WeakMap();

export function uiSource(node, attribute = "") {
  const value = attribute ? node?.getAttribute(attribute) : node?.data;
  const saved = sources.get(node)?.get(attribute);
  return saved && saved.rendered === value ? saved.source : value;
}

export function createWorkspaceLocalization(root) {
  const doc = root.ownerDocument;
  let translator, observing = false;
  const observer = new doc.defaultView.MutationObserver(records => {
    observer.disconnect();
    const added = new Set(), changed = new Set();
    for (const record of records) {
      for (const node of record.removedNodes) if (!root.contains(node)) localizeTree(node, false);
      for (const node of record.addedNodes) if (root.contains(node)) added.add(node);
      if (record.type !== "childList" && root.contains(record.target)) changed.add(record.target);
    }
    // Do not walk a freshly rendered subtree again for every mutation inside it.
    for (const node of added) {
      if (!insideAddedTree(node, added)) localizeTree(node, true);
    }
    for (const node of changed) {
      if (!added.has(node) && !insideAddedTree(node, added)) localizeNode(node, true);
    }
    observe();
  });

  function insideAddedTree(node, added) {
    for (let parent = node.parentElement; parent && parent !== root; parent = parent.parentElement) {
      if (added.has(parent)) return true;
    }
    return false;
  }

  function observe() {
    observer.observe(root, {subtree: true, childList: true, characterData: true,
      attributes: true, attributeFilter: ATTRIBUTES});
  }

  function localizeValue(node, attribute, translate) {
    const source = uiSource(node, attribute);
    const value = attribute ? node.getAttribute(attribute) : node.data;
    const element = attribute ? node : node.parentElement;
    // Only localize character names on coach controls. Player names can match them.
    const coach = element?.dataset?.coachName;
    const key = !attribute && element?.dataset?.i18nKey;
    let rendered = source;
    if (translate) {
      if (key) rendered = translator.workspaceExact(key) ?? source;
      else if (coach) rendered = source.replace(coach, translator.workspaceExact("Coach: " + coach) ?? coach);
      else if (element?.closest(PLAYSTYLE) && source.trim()) rendered = localizePlaystyle(source, element, attribute, translator);
      else rendered = translator.workspace(source);
    }
    if (!translate || rendered === source) sources.get(node)?.delete(attribute);
    else {
      if (!sources.has(node)) sources.set(node, new Map());
      sources.get(node).set(attribute, {source, rendered});
    }
    if (rendered === value) return;
    if (attribute) node.setAttribute(attribute, rendered);
    else node.data = rendered;
  }

  function localizeNode(node, translate) {
    if (node.nodeType === 3) {
      if (!translate || !node.parentElement?.closest(EXCLUDED + ", textarea")) localizeValue(node, "", translate);
      return;
    }
    if (node.nodeType !== 1 || (translate && node.closest(EXCLUDED))) return;
    for (const name of ATTRIBUTES) {
      if (node.hasAttribute(name)) localizeValue(node, name, translate);
    }
  }

  function localizeTree(node, translate) {
    localizeNode(node, translate);
    if (node.nodeType !== 1) return;
    const walker = doc.createTreeWalker(node, 5, {
      acceptNode: child => translate && child.nodeType === 1 && child.matches(EXCLUDED) ? 2 : 1,
    });
    if (translate && node.closest(EXCLUDED)) return;
    while (walker.nextNode()) localizeNode(walker.currentNode, translate);
  }

  return {
    translate(node) {
      if (observing) localizeTree(node, true);
    },
    setLanguage(next) {
      if (!observing && !next.hasWorkspace) return;
      for (const record of observer.takeRecords()) {
        for (const node of record.removedNodes) if (!root.contains(node)) localizeTree(node, false);
      }
      observer.disconnect();
      translator = next;
      doc.documentElement.lang = next.hasWorkspace ? next.language : "en";
      localizeTree(root, next.hasWorkspace);
      observing = next.hasWorkspace;
      if (observing) observe();
    },
  };
}
