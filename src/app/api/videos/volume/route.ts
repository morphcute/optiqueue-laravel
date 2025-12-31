import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  try {
    const { volume } = await req.json();

    if (typeof volume !== "number" || volume < 0 || volume > 100) {
      return NextResponse.json(
        { 
          status: "error",
          error: "Volume must be a number between 0 and 100" 
        },
        { status: 400 }
      );
    }

    // Volume control happens via localStorage and BroadcastChannel
    // This endpoint just validates the request
    console.log("Volume update received:", volume);

    return NextResponse.json({
      status: "success",
      message: "Volume updated",
      volume,
    });
  } catch (error) {
    console.error("Error updating volume:", error);
    return NextResponse.json(
      { 
        status: "error",
        error: "Failed to update volume",
        details: error instanceof Error ? error.message : String(error)
      },
      { status: 500 }
    );
  }
}