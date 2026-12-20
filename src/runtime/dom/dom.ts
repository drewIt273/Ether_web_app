/**
 * Instance by DrewIt
 */

import {Module} from "@core/module";
import {NodeMetaDataInit} from "./ui-root";
import {DOMInterfaceError, NodeHierarchyError} from "@core/error";
import {storageapi} from "@assets/storageapi";
import {stylesheet} from "@assets/stylesheet";
import {vector} from "./vectors";
import {TippyModule} from "./floating";

interface NodeMessageResolver {
    resolve(sender: Node, receiver: DOMMsgTarget, data: any, ...args: any[]): void
    subscribe(node: Node, key: any, ...fn: Handler[]): void
    unsubscribe(node: Node, key: any, fn?: Handler|null): void
}

interface UiEventsInterface {
    onEvent(ev: keyof GlobalEvents, node: Node, ...handlers: ((ev: Event) => void)[]): void
    unEvent(node: Node, ev?: keyof GlobalEvents | null): void
    keyEvent(node: Node, keys: string[], handler: ((ev: Event) => void)): void
    unKey(node: Node): void
}

interface UiStatesInterface {
    setState(node: Node, state: string, opts?: {schedule?: boolean, attr?: boolean}): void
    defineState(node: Node, state: string, call: Handler): void
    defineCompute(node: Node, state: string, call: Handler): void
    hasState(node: Node, state: string): boolean | undefined
}

interface UiAnimationInterface {
    animate(node: Node, frames: MotionFrame[], opts: UiMotionOptions): Animation
    play(node: Node, motion: string | Animation, options?: AnimationPlayOptions): void
    stagger(nodes: Node[], motion: string | Animation, delay: number, options?: AnimationPlayOptions): void
    linear(anims: Animation[]): void
}

export class DOMInterface extends Module {

    observer: MutationObserver
    nodeMsg: NodeMessageResolver
    root: HTMLElement
    rune: Rune
    Tippy: TippyModule | null
    constructor(r: Rune) {
        super(r)
        this.rune = r
        this.observer = new MutationObserver(muts => {
            const rn = (n: Node) => {
                n.rune.id = this.rune.ID
                n.rune.isRuneRoot = false
            }
            for (const mut of muts) {
                if (mut.addedNodes) for (const added of mut.addedNodes) {
                    rn(added), added.childNodes.forEach(c => rn(c));
                    (added as Element).setAttribute('_hide_', '')
                    const call = (n: Node) => {
                        n.$.belongsTo = this
                        const r = this.rune.events.ActiveListeners.find((v, k) => ((k === 'append') && v.find(a => a.node === n)) ? !0 : !1), k = r?.find(v => v.node === n); // @ts-expect-error
                        if (k) k.fn.forEach(f => f())
                        n.$.onevent.forEach((v, k) => {
                            if (k === 'append') v.forEach(fn => fn());
                            this.GlobalEvents.onEvent(k, n, ...v)
                        }), n.$.onevent.clear()
                        if (n.$.uikey) {
                            const a = storageapi.o.get('uistates')?.[n.$.uikey]
                            if (a) queueMicrotask(() => {
                                if (n.$.hasDefinedState(a)) n.$.setState(a)
                            })
                        }
                        n.$.motion.pending.a.forEach((v, k) => n.$.motion.animate(k, v))
                        let a: Animation[] = []
                        n.$.motion.pending.p.forEach((v, k) => {
                            if (v?.type === 'linear') a.push(k as Animation)
                            else n.$.motion.play(k, v)
                        })
                        if (a.length) this.GlobalMotion.linear(a)
                        n.childNodes.forEach(a => call(a))
                    }
                    call(added),
                    (added as Element).removeAttribute('_hide_')
                }
                if (mut.removedNodes) for (const removed of mut.removedNodes) {
                    const call = (n: Node) => {
                        const r = this.rune.events.ActiveListeners.find((v, k) => ((k === 'remove') && v.find(a => a.node === n)) ? !0 : !1), k = r?.find(v => v.node === n); // @ts-expect-error
                        if (k) k.fn.forEach(f => f())
                        n.$.belongsTo = null
                        this.GlobalEvents.unEvent(n)
                        if (n.$.uikey) storageapi.o.set('uistates')?.(n.$.uikey, n.$.currentstate)
                        n.childNodes.forEach(n => call(n))
                    }
                    call(removed)
                }
            }
        })
        this.root = document.querySelector(`[${this.rune.config.approot}]`) ?? document.body
        this.nodeMsg = {
            resolve: (sender: Node, receiver: DOMMsgTarget, data: any, ...args: any[]) => {
                let r = restarget(receiver, this)
                const fn = (n: Node) => {
                    let o = n.$.belongsTo
                    if (o && o === this) {
                        const hs = n.$.mappedData.get(data)
                        if (hs) for (const fn of hs) fn.apply(n, args)
                        sender.$.emittedData = data
                    }
                }
                if (r instanceof Node) fn(r)
                else if (Array.isArray(r)) r.forEach(n => fn(n))
            },
            subscribe: (node: Node, key: any, ...fn: Handler[]) => {
                if (node.$.belongsTo === this) {
                    const existing = node.$.mappedData.get(key)
                    if (!existing) node.$.mappedData.set(key, [...fn])
                    else existing.push(...fn)
                }
                else throw new DOMInterfaceError(`Node ${node.$.ID} out of reach`)
            },
            unsubscribe: (node: Node, key: any, fn: Handler|null = null) => {
                if (node.$.belongsTo === this) {
                    const hs = node.$.mappedData.get(key)
                    if (hs)
                        if (fn) {
                            node.$.mappedData.set(key, hs.filter(h => h !== fn))
                        }
                        else node.$.mappedData.delete(key)
                }
                else throw new DOMInterfaceError(`Node ${node.$.ID} is out of reach`)
            },
        }
        this.root.rune = {
            id: this.rune.ID,
            isRuneRoot: true
        }, this.Tippy = null
    }

    async onInit() {
        if (typeof window === 'undefined') return new Error('[DOM] not running in browser environment')
        else {
            await NodeMetaDataInit(),
            Object.defineProperty(window, 'vector', {
                get() {
                    return vector
                },
                enumerable: false,
                configurable: false
            })
            this.init = !0
        }
    }

    async onReady() {
        const s = new stylesheet({id: '_rune-injected-styles_'}); s.mount()
        s.css({
            '*[_hide_]': {display: 'none'}
        }),
        this.Tippy = new TippyModule()
        this.observer.observe(this.root, {childList: true, subtree: true})
        this.ready = !0
    }

    append(node: Node, into: Node = this.root) {
        if (this.root.contains(into)) {
            const e = NodeHierarchyCheck(node)
            if (e) throw e
            if ((h$(into) > h$(node)) || (h$(into) && h$(node)) === 0) into.appendChild(node), node.$.module?.root.o.mount?.()
            else throw new NodeHierarchyError(`${into.$.tag} cannot mount ${node.$.tag}`)
        }
        else throw new DOMInterfaceError(`Node ${into} is out of reach`)
        return (node: Node, into: Node = this.root) => this.append(node, into)
    }

    query(s: string) {
        return Array.from(this.root.querySelectorAll(s))
    }

    GlobalEvents: UiEventsInterface = {
        onEvent: (ev: keyof GlobalEvents, node: Node, ...handlers: ((ev: Event) => void)[]) => {
            this.#be(node, () => this.IMC.emit('ln', this.rune.events, [ev, node, ...handlers]), 'uiEvent')
        },

        unEvent: (node: Node, ev: keyof GlobalEvents | null = null) => {
            this.#be(node, () => this.IMC.emit('un', this.rune.events, [node, ev]), 'uiEvent')
        },

        keyEvent: (node: Node, keys: string[], handler: ((ev: Event) => void)) => {
            this.#be(node, () => this.IMC.emit('kc', this.rune.events, [keys, node, handler]), 'uiEvent')
        },

        unKey: (node: Node) => {
            this.#be(node, () => this.IMC.emit('ku', this.rune.events, [node]), 'uiEvent')
        }
    }

    GlobalStates: UiStatesInterface = {
        setState: (node, state, opts = {schedule: false}) => {
            this.#be(node, () => this.IMC.emit('set', this.rune.states, [node, state, opts]), 'uiState')
        },

        defineState: (node, state, call) => {
            this.#be(node, () => this.IMC.emit('df', this.rune.states, [node, state, call]), 'uiState')
        },

        defineCompute: (node, state, call) => {
            this.#be(node, () => this.IMC.emit('dc', this.rune.states, [node, state, call]), 'uiState')
        },

        hasState: (node, state) => {
            const o = this.rune.states.reg.get(node)
            if (o) return Object.hasOwn(o, state)
            else return undefined
        },
    }

    GlobalMotion: UiAnimationInterface = {
        animate: (node, frames, opts) => {
            return this.#be(node, () => this.IMC.emit('anim', this.rune.motion, [node, frames, opts]), 'uiAnimation') as Animation
        },

        play: (node, key, opts = {action: 'forward', commit: true}) => {
            return this.#be(node, () => this.IMC.emit('play', this.rune.motion, [node, key, opts]), 'uiAnimation') as Animation
        },

        stagger: (nodes, key, del, opts) => {
            nodes.forEach((n, i) => {
                this.GlobalMotion.play(n, key, {delay: del * (i + 1), ...opts})
            })
        },

        linear(anims) {
            for (let i = 0; i < anims.length; i++) {
                anims[i]?.addEventListener('finish', () => anims[i++]?.play())
            }
            anims[0]?.play()
        },
    }

    #be(node: Node, emit: Handler, type: 'uiEvent' | 'uiState' | 'uiAnimation') {
        if (node.$.belongsTo === this) return emit()
        else {
            const r = node.$.belongsTo?.rune
            if (r) {
                const o = this.rune.proxy.send({type: type, msg: node}, r)
                o.then(v => {
                    if (v?.type === 'rejected') throw OutOfReachError(node)
                    else return emit()
                })
            }
        }
    }
}

function OutOfReachError(n: Node) {
    return new DOMInterfaceError(`Node with ID ${n.$.ID} is out of reach`)
}

function NodeHierarchyCheck(n: Node) {
    const p = n.parentElement
    if (p) if (h$(n) > h$(p) && h$(p) !== 0) return new NodeHierarchyError(`${n.$.tag} cannot mount ${p.$.tag}`)
    if (n.childNodes.length) {
        n.childNodes.forEach(k => {
            let e = NodeHierarchyCheck(k)
            if (e) throw e
        })
    }
}

function h$(n: Node) {
    const t = n.$.tag
    if (t === 'uicell') return 1
    else if (t === 'uiblock') return 2
    else if (t === 'uicomp') return 3
    else return 0
}

function restarget(n: DOMMsgTarget, dom: DOMInterface) {
    return n instanceof Node ? n : typeof n === 'string' ? n.startsWith(':') ? getNodeByUIKey(n.substring(1)) : Array.from(dom.root.querySelectorAll(n)) : null
}

export type D = DOMInterface