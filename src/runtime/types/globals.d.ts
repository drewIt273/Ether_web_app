/**
 * Instance by DrewIt
 */

import {U, F} from "@dom/ui-root"; import {Rune as R} from "@core/rune"; import {D} from "@dom/dom"; import {G} from "@core/events"; import {vector as v} from "@dom/vectors"; import {storageapi as O} from "@assets/storageapi"; import {ui as I} from "../../app/module"; import {ModuleDefinitionObject as MO} from "../../app/module"; import {Tooltip} from "@dom/floating"; import {Props} from "tippy.js"; import {edb as DB} from "@app/storage";

declare global {
    type UINode = U;
    type HNode = HTMLElement | SVGElement
    type Handler<T extends unknown = any> = (...args: any[]) => T;
    type Rune = R
    type DOMInterface = D
    type GlobalEvents = G
    type Fiber = F
    interface Node {
        rune: {
            id: string
            isRuneRoot: boolean
        }
        $: NodeMetaData
        jsx: (o: Fiber) => this
    }
    interface NodeMetaData extends NodeMsgResolverUnit, UiNodeDependency {
        tag: NodeMetaTag
        uikey?: string
        belongsTo: DOMInterface | null
        prevstate: string | null
        currentstate: string | null
        onevent: Map<keyof GlobalEvents, ((ev?: Event) => any)[]>
        prop: FiberDepRecord
        pendingStates: Map<string, {type: 'static'|'computed', fn: Handler}> & Map<string, string>
        motion: UiNodeAnimation
        cacheapi: NodePerisitedDataResolverUnit
        readonly module: UiModule | undefined
        uicomp?: UiComponent
        readonly ID: NodeID
        readonly mounted: boolean
        readonly node: Node
        attrs(o: Record<string, string>): void
        createTooltip(props?: Partial<Props>): void
        findAll(n: string): Element[]
        find(n: string): Element | null
        on(ev: keyof GlobalEvents, ...calls: ((ev?: Event | undefined) => void)[]): void
        off(ev?: keyof GlobalEvents | null): void
        keycall(keys: string[], fn: (ev: Event) => void): void
        unbindkeys(): void
        defineState(state: string, call?: Handler): this['defineState']
        defineComputedState(state: string, call?: Handler): this['defineComputedState']
        setState(state: string, opts?: {schedule?: boolean; attr?: boolean}): void
        hasDefinedState(s: string): boolean
        set onStateChange(fn: Handler)
        get onStateChange(): null | Handler
        ofn: Handler | null;
        [x: unique symbol]: {
            dom: DOMInterface | null
            ofn: Handler | null
            dfn: Handler | null
        }
    }
    interface NodeMsgResolverUnit {
        emittedData: null | any
        receivedData: null | any
        mappedData: Map<any, Handler[]>
        emit(data: any, to: DOMMsgTarget, ...args: any[]): void
        map(data: any, ...fn: Handler[]): void
        unmap(data: any, fn?: Handler | null): void
    }
    interface NodePerisitedDataResolverUnit {
        onChangeData: Handler | null
        resolveData: (key: StorageKeyReference, data: any) => void
        defineBehavior: (key: StorageKeyReference, fn: Handler) => void
        dep: Partial<Record<StorageKeyReference, Handler>>
    }
    interface UiNodeDependency {
        dependsOn(sourceNode: Node, fn: (changeData: any) => any): void
    }
    interface UiNodeAnimation extends AnimationPlayType {
        state: 'running' | 'pending' | 'paused' | 'null'
        current: Animation | null
        defs: Map<string, Animation>
        pending: {
            a: Map<string, UiMotionOptions>
            p: Map<Animation | string, AnimationPlayOptions | undefined>
        }
        buffer: Partial<Record<keyof CSSStyleProperties, string>>
        define<K extends string>(key: K, frames: MotionFrame[]): (o: UiMotionOptions) => Animation | undefined
        undef(key: string): void
        onanime(ev: keyof GlobalEvents, key: string, opts?: {target: Node | null, options: UiMotionOptions}): void
        animate(key: string, opts?: UiMotionOptions): Animation | undefined
        play(motion: string | Animation, options?: AnimationPlayOptions): void
        [x: symbol]: Map<string, MotionFrame[]>
    }
    interface AnimationPlayType {
        reverseThenPlay(key: string, options?: AnimationPlayOptions): void
        stagger(nodes: Node[] | string, key: string | Animation, delay: number): void
        linear(anims: (string | Animation)[]): void
    }
    type DOMMsgTarget = Node | string | `:${string}`
    type NodeMetaTag = 'uicell' | 'uiblock' | 'uicomp' | 'node'
    type UiElementInterfaceMap = HTMLElementTagNameMap & SVGElementTagNameMap
    type HTMLTagName = keyof HTMLElementTagNameMap | keyof SVGElementTagNameMap
    type FiberDepRecord = Record<string, any>
    type NodeID = string
    type ModuleDefinitionObject = MO
    const jsx: <K extends HTMLTagName>(n: K, o: Fiber) => UiElementInterfaceMap[K]
    const getNodeByUIKey = (s: string) => Node as Node || undefined
    const vector = v
    const storageapi = O
    var ui = I
    var edb = DB
}
