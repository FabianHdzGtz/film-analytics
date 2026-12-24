import { loadData } from "./data.js";
import { drawTimeline } from "./charts/timeline.js";


async function main() {


    const { diary, films, filmsById } = await loadData();

    drawTimeline(diary, filmsById)


}
main();