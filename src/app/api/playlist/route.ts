import { playlistService } from "@/src/services/PlaylistService";
import { NextRequest, NextResponse } from "next/server";

export async function POST(body: NextRequest){

    const { name } = await body.json();

    const playlist = await playlistService.create(name);

    return NextResponse.json(playlist);

}