import { useNavigate } from "react-router-dom";
import type { AnimeAnnDataType, AnimeAnnRelatedType } from "../../services/infra/Ann/iAnnApi";
import type { LinkesTypes } from "../../services/infra/AniSong/iAniSongApi";
import type { JikanAnimeDataType } from "../../services/infra/Jikan/iJikanApi";

type Props = {
    annData?: AnimeAnnDataType;
    annRelated?: AnimeAnnRelatedType;
    linksIds: LinkesTypes;
    jikanData?: JikanAnimeDataType;
}

const AnimeInformation = ({ annData, annRelated, linksIds, jikanData }: Props) => {
    const navigate = useNavigate();

    return (<>
        <div className='d-flex gap-2 mb-2 flex-wrap'>
            <div className='col-12 col-md-4 col-xl-3 d-flex mb-3'>
                <img className='cover-anime mx-auto rounded' src={annData?.image_cover} alt="cover" />
            </div>
            <div className='col'>
                {annRelated && <>
                    {annRelated.prev.length > 0 && <>
                        <h5 className="my-2">Related - Previous</h5>
                        <div className="d-flex column-gap-2 flex-row flex-wrap">
                            {annRelated.prev.map(anime => (
                                <button key={"list-season" + anime.id} onClick={() => navigate("/anime/" + anime.id)} type="button" className="btn btn-sm btn-outline-light mb-2 card-click">
                                    {`${anime.name} (${anime.type})`}
                                </button>
                            ))}
                        </div>
                    </>}
                    {annRelated.next.length > 0 && <>
                        <h5 className="my-2">Related - Next</h5>
                        <div className="d-flex column-gap-2 flex-row flex-wrap">
                            {annRelated.next.map(anime => (
                                <button key={"list-season" + anime.id} onClick={() => navigate("/anime/" + anime.id)} type="button" className="btn btn-sm btn-outline-light mb-2 card-click">
                                    {`${anime.name} (${anime.type})`}
                                </button>
                            ))}
                        </div>
                    </>}
                </>}
                <h5 className="my-2">Information</h5>
                <ul className="list-group">
                    <li className='list-group-item p-0'>
                        <table className="table table-anime table-hover mb-0">
                            <tbody>
                                <tr>
                                    <td className="py-1" colSpan={6}>{jikanData?.data.title} - ({jikanData?.data.type})</td>
                                </tr>
                                <tr>
                                    <td className="py-1" colSpan={6}>{jikanData?.data.titleEnglish}</td>
                                </tr>
                                <tr>
                                    <th className="py-1">Episodies: </th>
                                    <td className="py-1" colSpan={3}>{jikanData?.data.episodes}</td>
                                    <th className="py-1">Duration: </th>
                                    <td className="py-1" colSpan={3}>{jikanData?.data.duration}</td>
                                </tr>
                                <tr>
                                    <th className="py-1">Anime News Network:</th>
                                    <td className="py-1" colSpan={3} ><a href={`https://www.animenewsnetwork.com/encyclopedia/anime.php?id=${annData?.id}`} target='_blank'>ID: {annData?.id}</a></td>
                                    <th className="py-1">MyAnimeList:</th>
                                    <td className="py-1" colSpan={3}>
                                        {(linksIds.myanimelist === null) ?
                                            <span>No link available</span> :
                                            <a href={jikanData?.data.url} target='_blank'>ID: {linksIds.myanimelist}</a>
                                        }
                                    </td>
                                </tr>
                                <tr>
                                    <th className="py-1">Score (ANN): </th>
                                    <td className="py-1" colSpan={3}>{annData?.score}</td>
                                    <th className="py-1">Score (MAL): </th>
                                    <td className="py-1" colSpan={3}>{jikanData?.data.score}</td>
                                </tr>
                                <tr>
                                    <th className="py-1">Reviewer users (ANN): </th>
                                    <td className="py-1" colSpan={3}>{annData?.scoreReviewer}</td>
                                    <th className="py-1">Reviewer users (MAL): </th>
                                    <td className="py-1" colSpan={3}>{jikanData?.data.scoredBy}</td>
                                </tr>
                                <tr>
                                    <th className="py-1">Status:</th>
                                    <td className="py-1" colSpan={3}>{jikanData?.data.status}</td>
                                    <th className="py-1">Vintage:</th>
                                    <td className="py-1" colSpan={3}>{jikanData?.data.aired.string}</td>
                                </tr>
                                <tr>
                                    <th className="py-1">Studios:</th>
                                    <td className="py-1" colSpan={3}>
                                        <ul>
                                            {annData?.studios.map((item) => (
                                                <li key={item}>
                                                    <span>{item}</span>
                                                </li>
                                            ))}
                                        </ul>
                                    </td>
                                    <th className="py-1">Oficial Links:</th>
                                    <td className="py-1" colSpan={3}>
                                        <ul>
                                            {annData?.links.map((item) => (
                                                <li key={item.url}>
                                                    <a href={item.url} target="_blank">{item.name}</a>
                                                </li>
                                            ))}
                                        </ul>
                                    </td>
                                </tr>
                                <tr>
                                    <td className="py-1" colSpan={6}>
                                        <span className='fw-bold'>Synopsis:</span>
                                        <br />
                                        {annData?.synopsis}
                                    </td>
                                </tr>
                            </tbody>
                        </table>
                    </li>

                </ul>
            </div>
        </div>
    </>);
}

export default AnimeInformation;