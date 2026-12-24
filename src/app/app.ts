/**
 * Instance by DrewIt
 */

import {Rune} from "@core/rune";
import {ui} from "./module";
import {edb} from "./storage";

const rune = new Rune(), a = await rune.boot()
if (a instanceof Error) throw a

export const dom = rune.dom, scheduler = rune.scheduler;

// Setting the database into the window scope.
Object.defineProperty(window, "edb", {enumerable: false, configurable: false, get() {return edb}});

(async function() {
    // Requiring default modules and appending their root nodes into the dom.
    const sidebar = await ui.require('sidebar'), main = await ui.require('mainLayoutConstructive')
    if (dom.ready) {
        dom.append(jsx('main', {uikey: "main", class: 'd-flex w-full'}))

        ui.load('sidebar', {dom: dom, parent: 'main'})
        ui.load('mainLayoutConstructive', {dom: dom, parent: 'main'})
    }

    // Define the session key of the CacheObject if it is undefined.
    if (!storageapi.o.has('session')) storageapi.o.set('session', {
        constructedModule: 'issues'
    })

    // Loads the Constructive UiModule of the previous session.
    await ui.load(storageapi.o.get('session')?.constructedModule as keyof UiModulesInterfaceMap)

    // Defining and appending a node which will serve as a container for popups excluding notification banners.
    dom.append(jsx('div', {uikey: "popup-layer"}))
})()
