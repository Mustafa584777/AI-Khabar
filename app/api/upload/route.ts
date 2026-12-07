import { NextResponse } from 'next/server';
import {
  pingCloudinaryRest,
  resolveCloudinaryCredentials,
  uploadImageToCloudinary,
} from '@/lib/cloudinary-server';
import {
  resolveGitHubAssetsConfig,
  testGitHubAssetsConnection,
  uploadImageToGitHubAssets,
} from '@/lib/github-assets-server';

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const isTest = searchParams.get('test') === 'true';
    const providerParam = searchParams.get('provider');

    const ghConfig = resolveGitHubAssetsConfig();
    const clConfig = await resolveCloudinaryCredentials();

    if (isTest) {
      if (providerParam !== 'cloudinary' && ghConfig.isConfigured) {
        const ghTest = await testGitHubAssetsConnection();
        return NextResponse.json({
          configured: ghTest.configured,
          success: ghTest.success,
          provider: 'github_cdn',
          owner: ghTest.owner,
          repo: ghTest.repo,
          branch: ghTest.branch,
          cdnBaseUrl: ghTest.cdnBaseUrl,
          message: ghTest.success
            ? `Connected to GitHub Assets (${ghTest.owner}/${ghTest.repo}@${ghTest.branch}) via jsDelivr CDN!`
            : undefined,
          error: ghTest.error,
        });
      }

      if (!clConfig.isConfigured) {
        return NextResponse.json({
          configured: false,
          success: false,
          provider: 'none',
          error:
            'No cloud media storage configured. Set GITHUB_ASSETS_TOKEN (recommended) or Cloudinary credentials.',
        });
      }

      try {
        const pingResult = await pingCloudinaryRest(clConfig);
        return NextResponse.json({
          configured: true,
          success: true,
          provider: 'cloudinary',
          cloudName: clConfig.cloudName,
          pingResult,
          message: `Successfully connected to Cloudinary account (${clConfig.cloudName})!`,
        });
      } catch (pingErr: any) {
        return NextResponse.json({
          configured: true,
          success: false,
          provider: 'cloudinary',
          cloudName: clConfig.cloudName,
          error: pingErr?.message || 'Failed to ping Cloudinary API. Please check your credentials.',
        });
      }
    }

    if (ghConfig.isConfigured) {
      return NextResponse.json({
        configured: true,
        provider: 'github_cdn',
        owner: ghConfig.owner,
        repo: ghConfig.repo,
        branch: ghConfig.branch,
        cdnBaseUrl: ghConfig.cdnBaseUrl,
        cloudName: `${ghConfig.owner}/${ghConfig.repo}`,
      });
    }

    return NextResponse.json({
      configured: clConfig.isConfigured,
      cloudName: clConfig.isConfigured ? clConfig.cloudName : null,
      provider: clConfig.isConfigured ? 'cloudinary' : 'local_fallback',
    });
  } catch (error: any) {
    return NextResponse.json({ configured: false, error: error?.message || 'Error checking media storage status' });
  }
}

export async function POST(req: Request) {
  try {
    const contentType = (req.headers.get('content-type') || '').toLowerCase();
    let mediaData = '';
    let folder: string | undefined;
    let publicId: string | undefined;
    let exactPath: string | undefined;
    let extHint: string | undefined;
    let allowOverwrite = false;
    let isVideoUpload = false;

    if (contentType.includes('multipart/form-data')) {
      const formData = await req.formData();
      const fileEntry = formData.get('file') || formData.get('video') || formData.get('image');
      folder = (formData.get('folder') as string | null) || undefined;
      publicId = (formData.get('publicId') as string | null) || undefined;
      exactPath = (formData.get('exactPath') as string | null) || undefined;
      allowOverwrite = formData.get('allowOverwrite') === 'true';

      if (fileEntry && typeof fileEntry !== 'string') {
        const mime = (fileEntry.type || '').toLowerCase();
        const fileName = fileEntry.name || '';
        const MAX_VIDEO_BYTES = 24 * 1024 * 1024;
        if (fileEntry.size > MAX_VIDEO_BYTES) {
          return NextResponse.json(
            {
              success: false,
              error: `File too large (${(fileEntry.size / (1024 * 1024)).toFixed(1)} MB). Max upload size is 24 MB — for larger videos, paste a Direct Video URL.`,
            },
            { status: 413 }
          );
        }
        isVideoUpload =
          mime.startsWith('video/') || /\.(mp4|webm|mov|m4v|ogv)$/i.test(fileName);
        if (!extHint && fileName) {
          const m = fileName.toLowerCase().match(/\.([a-z0-9]+)$/);
          if (m) extHint = m[1];
        }
        const safeMime = mime || (isVideoUpload ? `video/${extHint === 'mov' ? 'quicktime' : extHint || 'mp4'}` : 'image/webp');
        const arrBuf = await fileEntry.arrayBuffer();
        mediaData = `data:${safeMime};base64,${Buffer.from(arrBuf).toString('base64')}`;
      } else if (typeof fileEntry === 'string') {
        mediaData = fileEntry;
      }
    } else {
      const body = await req.json();
      const { image, video, media, folder: f, publicId: pid, exactPath: ep, extHint: eh, allowOverwrite: ao } = body || {};
      mediaData = video || media || image || '';
      folder = f;
      publicId = pid;
      exactPath = ep;
      extHint = eh;
      allowOverwrite = Boolean(ao);
      isVideoUpload =
        Boolean(video) ||
        (typeof mediaData === 'string' &&
          (mediaData.startsWith('data:video/') || /\.(mp4|webm|mov|m4v|ogv)(?:[?#].*)?$/i.test(mediaData)));
    }

    if (!mediaData || typeof mediaData !== 'string') {
      return NextResponse.json({ error: 'No valid image or video data provided' }, { status: 400 });
    }

    // 1. Primary: GitHub Assets Repo + jsDelivr CDN
    const ghConfig = resolveGitHubAssetsConfig();
    let ghError: string | undefined;
    if (ghConfig.isConfigured) {
      const ghRes = await uploadImageToGitHubAssets(mediaData, {
        folder: folder || (isVideoUpload ? 'videos' : 'prompts'),
        publicId,
        exactPath,
        extHint,
        allowOverwrite,
      });
      if (ghRes.success && ghRes.url) {
        return NextResponse.json({
          url: ghRes.url,
          provider: 'github_cdn',
          path: ghRes.path,
          mediaType: isVideoUpload ? 'video' : 'image',
          success: true,
        });
      }
      ghError = ghRes.error || 'GitHub Assets upload failed';
    }

    // 2. Fallback: Cloudinary (images only; Cloudinary helper is configured for image uploads)
    if (!isVideoUpload) {
      const uploadRes = await uploadImageToCloudinary(mediaData, { folder, publicId });
      if (uploadRes.success && uploadRes.url) {
        return NextResponse.json({
          url: uploadRes.url,
          provider: 'cloudinary',
          public_id: uploadRes.publicId,
          mediaType: 'image',
          success: true,
        });
      }
    }

    // If GitHub was configured and failed, do NOT fake success with raw base64 fallback
    if (ghConfig.isConfigured) {
      return NextResponse.json(
        {
          success: false,
          provider: 'github_cdn',
          error: ghError || `Failed to upload ${isVideoUpload ? 'video' : 'image'} to GitHub Assets`,
        },
        { status: 502 }
      );
    }

    // 3. Local fallback only when no cloud provider is configured (avoid storing multi-MB video data URI in JSON)
    if (isVideoUpload && mediaData.startsWith('data:video/')) {
      return NextResponse.json(
        {
          success: false,
          error: 'GitHub Assets storage (GITHUB_ASSETS_TOKEN) is required for uploading video files, or paste a Direct Video URL.',
        },
        { status: 400 }
      );
    }

    return NextResponse.json({
      url: mediaData,
      provider: 'fallback',
      mediaType: isVideoUpload ? 'video' : 'image',
      success: true,
      message: 'Media cloud upload fallback used.',
    });
  } catch (error: any) {
    console.error('Upload route processing error:', error?.message || error);
    return NextResponse.json(
      { error: error?.message || 'Upload processing failed' },
      { status: 500 }
    );
  }
}
