import { listProjects, loadMediaSession } from './storage.js';

const $ = selector => document.querySelector(selector);
const STATE_KEY = 'klicqq-social-local';
const current = window.KlicqqIdentity?.session();
const owner = current?.email || 'guest@klicqq.local';
const hiddenKey = `klicqq-history-hidden:${owner}`;
let social = {};
let mediaDbPromise;
let pictureUrls = [];
let renderedHistoryIds = [];

try { social = JSON.parse(localStorage.getItem(STATE_KEY) || '{}') || {}; } catch {}

function hiddenIds() {
  try { return new Set(JSON.parse(localStorage.getItem(hiddenKey) || '[]')); } catch { return new Set(); }
}

function posts() { return Array.isArray(social.posts) ? social.posts : []; }
function postById(id) { return posts().find(post => post.id === id) || null; }
function stableId(type, target) { return `current:${type}:${target}`; }

function collectHistory() {
  const entries = (Array.isArray(social.activityHistory) ? social.activityHistory : [])
    .filter(item => item.owner === owner)
    .map(item => ({ ...item }));
  const known = new Set(entries.map(item => item.type + ':' + (item.targetId || item.id)));
  const add = (type, targetId, created, details = {}) => {
    const key = type + ':' + targetId;
    if (known.has(key)) return;
    known.add(key);
    entries.push({ id: stableId(type, targetId), owner, type, targetId, created: Number(created) || null, ...details });
  };

  for (const post of posts()) {
    if (post.owner !== owner) continue;
    if (!post.kind || post.kind === 'post') add('post', post.id, post.created, { postId: post.id, text: post.text || '', mediaId: post.mediaId });
    else if (post.kind === 'post-share' || post.kind === 'comment-share') {
      const source = post.sharedPostId ? postById(post.sharedPostId) : null;
      add('share_post', post.id, post.created, { postId: source?.id, text: source?.text || post.sharedComment?.postText || post.sharedComment?.text || '', mediaId: source?.mediaId });
    }
  }

  for (const [type, bucket] of [['like', social.likes], ['favorite', social.favorites], ['bookmark', social.bookmarks]]) {
    for (const [postId, list] of Object.entries(bucket || {})) {
      if (!(list || []).some(item => (typeof item === 'string' ? item : item?.from) === owner)) continue;
      const post = postById(postId);
      add(type, postId, null, { postId, text: post?.text || '', mediaId: post?.mediaId });
    }
  }

  const collectComments = (postId, comments) => {
    for (const comment of comments || []) {
      if (comment.from === owner) add('comment', comment.id || postId, comment.created, { postId, text: comment.text || '', mediaId: postById(postId)?.mediaId });
      collectComments(postId, comment.replies || []);
    }
  };
  for (const [postId, comments] of Object.entries(social.comments || {})) collectComments(postId, comments);

  for (const [postId, list] of Object.entries(social.reposts || {})) {
    for (const repost of list || []) if (repost.from === owner) {
      const post = postById(postId);
      add('repost', postId, repost.created, { postId, text: post?.text || '', mediaId: post?.mediaId });
    }
  }

  for (const person of social.follows?.[owner] || []) {
    add('follow', person, null, { personName: social.profiles?.[person]?.username || person });
  }
  for (const story of [...(social.stories || []), ...(social.storyTrash || [])]) {
    if (story.owner === owner) add('story', story.id, story.created, { text: story.caption || '', mediaId: story.mediaId, mediaType: story.mediaType });
  }
  for (const projectId of social.shared?.[owner] || []) add('work_share', projectId, null, { text: 'Shared work to your profile' });
  for (const message of social.messages || []) if (message.from === owner) add('message', message.id, message.created, { text: message.type === 'voice' ? 'Sent a voice message' : message.text || '', mediaId: message.mediaId, mediaType: message.type === 'voice' ? 'audio' : null });
  for (const group of social.groups || []) if (group.owner === owner) add('group', group.id, group.created, { text: group.name || 'Group chat' });
  for (const draft of social.drafts || []) if (draft.owner === owner) add('draft', draft.id, draft.created, { text: draft.text || draft.mediaName || 'Post draft', mediaId: draft.mediaId, mediaType: draft.mediaType });

  return entries.sort((a, b) => (Number(b.created) || 0) - (Number(a.created) || 0));
}

const labels = {
  post: 'Published a post', post_visibility: 'Changed a post’s visibility', work_visibility: 'Changed shared work visibility', like: 'Liked a post', favorite: 'Favorited a post', bookmark: 'Bookmarked a post',
  repost: 'Reposted a post', comment: 'Commented on a post', follow: 'Followed a creator', unfollow: 'Unfollowed a creator',
  follow_request: 'Requested to follow a creator', story: 'Shared a story', work_share: 'Shared work to your profile',
  share_post: 'Shared a post', message: 'Sent a message', group: 'Created a group chat', draft: 'Saved a post draft', project: 'Worked on a design', template: 'Added a template', video: 'Edited a video clip'
};

function describe(item) {
  if (item.action === 'remove') return ({ like: 'Removed a like from a post', favorite: 'Removed a favorite from a post', bookmark: 'Removed a bookmark from a post', repost: 'Removed a repost', work_share: 'Removed shared work from your profile' })[item.type] || (labels[item.type] || 'Klicqq activity');
  return item.label || labels[item.type] || 'Klicqq activity';
}

function dateLabel(timestamp) {
  const value = Number(timestamp);
  return Number.isFinite(value) && value > 0 ? new Date(value).toLocaleString() : 'Date not recorded';
}

function openSocialMediaDb() {
  if (!mediaDbPromise) mediaDbPromise = new Promise((resolve, reject) => {
    const request = indexedDB.open('klicqq-social-media', 1);
    request.onupgradeneeded = () => { if (!request.result.objectStoreNames.contains('media')) request.result.createObjectStore('media', { keyPath: 'id' }); };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  return mediaDbPromise;
}

async function getMedia(id) {
  if (!id) return null;
  try {
    const db = await openSocialMediaDb();
    return await new Promise((resolve, reject) => {
      const request = db.transaction('media', 'readonly').objectStore('media').get(id);
      request.onsuccess = () => resolve(request.result || null);
      request.onerror = () => reject(request.error);
    });
  } catch { return null; }
}

function projectThumbnail(data, title) {
  const canvas = document.createElement('canvas');
  canvas.width = 320; canvas.height = 180;
  const context = canvas.getContext('2d');
  let model = data;
  try { if (typeof model === 'string') model = JSON.parse(model); } catch { model = {}; }
  context.fillStyle = model?.bg || '#f0f4e6';
  context.fillRect(0, 0, canvas.width, canvas.height);
  const scaleX = canvas.width / (Number(model?.width) || 1280);
  const scaleY = canvas.height / (Number(model?.height) || 720);
  for (const part of (model?.items || []).slice(0, 18)) {
    if (part.type === 'shape') {
      context.fillStyle = part.color || '#d9fa68';
      context.fillRect((Number(part.x) || 0) * scaleX, (Number(part.y) || 0) * scaleY, Math.max(2, (Number(part.width) || 120) * scaleX), Math.max(2, (Number(part.height) || 60) * scaleY));
    } else if (part.type === 'text' && part.text) {
      context.fillStyle = part.color || '#252820';
      context.font = `700 ${Math.max(10, Math.min(26, (Number(part.fontSize) || 36) * scaleY))}px system-ui`;
      context.fillText(String(part.text).slice(0, 42), (Number(part.x) || 20) * scaleX, (Number(part.y) || 80) * scaleY + 22, canvas.width * .82);
    }
  }
  if (!(model?.items || []).length) {
    context.fillStyle = '#35451a'; context.font = '700 19px system-ui'; context.fillText(String(title || 'Design').slice(0, 30), 18, 98, 280);
  }
  return canvas;
}

function findStory(id) { return [...(social.stories || []), ...(social.storyTrash || [])].find(item => item.id === id); }

async function fillPicture(frame, item) {
  let mediaId = item.mediaId;
  let mediaType = item.mediaType;
  if (!mediaId && item.type === 'story') { const story = findStory(item.targetId); mediaId = story?.mediaId; mediaType = story?.mediaType; }
  if (!mediaId && item.postId) {
    let post = postById(item.postId);
    if (post?.kind === 'post-share') post = postById(post.sharedPostId);
    mediaId = post?.mediaId; mediaType = post?.mediaType;
  }
  if (item.type === 'project' && item.projectData) { frame.replaceChildren(projectThumbnail(item.projectData, item.text)); return; }
  if (item.thumbnail) { const image = document.createElement('img'); image.alt = ''; image.src = item.thumbnail; frame.replaceChildren(image); return; }
  const media = await getMedia(mediaId);
  if (!frame.isConnected) return;
  if (media?.blob && mediaType !== 'audio') {
    const url = URL.createObjectURL(media.blob); pictureUrls.push(url);
    const image = document.createElement(mediaType === 'video' || media.type === 'video' ? 'video' : 'img');
    image.src = url;
    if (image.tagName === 'VIDEO') { image.muted = true; image.preload = 'metadata'; image.playsInline = true; }
    else image.alt = '';
    frame.replaceChildren(image);
    return;
  }
  const symbol = document.createElement('span');
  symbol.textContent = ({ post: '▧', like: '♡', favorite: '★', bookmark: '🔖', repost: '↻', comment: '▤', follow: '＋', story: '◌', project: '▧', video: '▶', message: '✉', group: '♧', draft: '▤' })[item.type] || '✦';
  frame.replaceChildren(symbol);
}

function historyDestination(item){if(item.type==='project')return 'editor.html?project='+encodeURIComponent(item.targetId||item.id.replace('project:',''));if(item.type==='video')return 'video.html';const postId=item.postId||(['post','like','favorite','bookmark','repost','comment','share_post','post_visibility'].includes(item.type)?item.targetId:null);if(postId)return 'social.html?view=feed&post='+encodeURIComponent(postId);if(item.type==='follow'||item.type==='unfollow'||item.type==='follow_request')return 'social.html?view=profile&creator='+encodeURIComponent(item.targetId||'');if(item.type==='story')return 'social.html?view=profile&tab=stories';if(item.type==='work_share'||item.type==='work_visibility'||item.type==='template')return 'index.html#recentProjects';if(item.type==='message'||item.type==='group')return 'social.html?view=messages';return 'social.html?view=profile'}
function removeEntry(item) {
  const hidden = hiddenIds(); hidden.add(item.id);
  localStorage.setItem(hiddenKey, JSON.stringify([...hidden]));
  render();
}

async function render() {
  for (const url of pictureUrls) URL.revokeObjectURL(url);
  pictureUrls = [];
  const list = $('#historyList'); list.replaceChildren();
  const events = collectHistory();

  try {
    const projects = await listProjects();
    for (const project of projects) events.push({ id: `project:${project.id}`, type: 'project', targetId: project.id, created: project.updated || null, text: project.name || 'Design project', projectData: project.data });
  } catch {}
  try {
    const video = await loadMediaSession('video-studio-session');
    for (const [index, clip] of (video?.clips || []).entries()) events.push({ id: `video:${clip.id || index}`, type: 'video', created: clip.updated || clip.created || null, text: clip.name || clip.title || `Video clip ${index + 1}`, mediaId: clip.mediaId, mediaType: 'video' });
  } catch {}

  const hidden = hiddenIds();
  const visible = events.filter(item => !hidden.has(item.id)).sort((a, b) => (Number(b.created) || 0) - (Number(a.created) || 0));
  renderedHistoryIds = visible.map(item => item.id);
  $('#historyCount').textContent = visible.length ? `${visible.length} ${visible.length === 1 ? 'activity' : 'activities'}` : '';
  $('#clearHistory').disabled = !visible.length;
  $('#historyEmpty').hidden = visible.length > 0;

  for (const item of visible) {
    const card = document.createElement('article'); card.className = 'history-card'; card.tabIndex=0; card.setAttribute('role','link'); card.setAttribute('aria-label','Open '+describe(item)); const destination=historyDestination(item); card.onclick=event=>{if(event.target.closest('.history-remove'))return;location.href=destination};card.onkeydown=event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();location.href=destination}};
    const picture = document.createElement('div'); picture.className = 'history-picture';
    const copy = document.createElement('div'); copy.className = 'history-copy';
    const title = document.createElement('strong'); title.textContent = describe(item);
    const detail = document.createElement('p'); detail.textContent = item.personName || item.text || '';
    const time = document.createElement('time'); time.dateTime = item.created ? new Date(item.created).toISOString() : ''; time.textContent = dateLabel(item.created);
    copy.append(title); if (detail.textContent) copy.append(detail); copy.append(time);
    const remove = document.createElement('button'); remove.className = 'history-remove'; remove.type = 'button'; remove.textContent = '×'; remove.title = 'Remove from history'; remove.setAttribute('aria-label', 'Remove ' + describe(item) + ' from history'); remove.onclick = () => removeEntry(item);
    card.append(picture, copy, remove); list.append(card);
    fillPicture(picture, item);
  }
}

$('#clearHistory').onclick = async () => {
  const events = renderedHistoryIds;
  if (!events.length) return;
  const confirmed = await window.klicqqDialog.confirm('Clear your activity history? Your posts, projects, and saved items will remain in Klicqq.', { title: 'Clear history?', confirmLabel: 'Clear history', danger: true });
  if (!confirmed) return;
  const hidden = hiddenIds(); for (const id of events) hidden.add(id);
  localStorage.setItem(hiddenKey, JSON.stringify([...hidden]));
  render();
};

const avatar = $('#historyAvatar');
if (current?.email) window.KlicqqIdentity?.apply(current.email, avatar, current.username || 'M');
render();
