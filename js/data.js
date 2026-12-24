export async function loadData() {

    const parseDate = d3.timeParse("%Y-%m-%d");


    const diary = await d3.csv("./data/diary.csv", d => ({
        tmdb_id: Number(d.tmdb_id),
        watched_date: parseDate(d.watched_date),
        rating: Number(d.rating)
    }));


    const films = await d3.json("./data/films.json");


    const filmsById = d3.index(films, d => d.tmdb_id);

    return { diary, films, filmsById };

}