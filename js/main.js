import { loadData } from "./data.js";
import { drawTimeline } from "./charts/timeline.js";
import { drawGenreBubbles } from "./charts/genreBubbles.js";
import { drawRatingHistogram } from "./charts/ratingHistogram.js";




async function main() {


    const { diary, films, filmsById } = await loadData();

    drawTimeline(diary, filmsById)

    const { topGenres, updateGenre } = drawGenreBubbles(diary);
    const { updateHistogram } = drawRatingHistogram(diary, topGenres);


  const genreButtons = d3.select("#genre-selector")
    .selectAll("button")
    .data(topGenres)
    .join("button")
    .attr("type", "button")
    .text(d => d)
    .attr("aria-pressed", d => d === topGenres[0]);



    genreButtons.on("click", (event, d) => {
        updateGenre(d);
        genreButtons.attr("aria-pressed", genre => genre === d);

    });

}
main();