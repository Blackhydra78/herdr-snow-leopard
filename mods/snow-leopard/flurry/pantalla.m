// La pantalla de Flurry para el diseño Snow Leopard: abre una ventana negra en
// cada monitor y dibuja con el motor original de Calum Robinson (Source/, BSD).
// Se va con el mouse, un clic o una tecla. Con --captura archivo.png segundos,
// dibuja sin abrir nada y guarda el último cuadro.
#define GL_SILENCE_DEPRECATION
#import <Cocoa/Cocoa.h>
#import <OpenGL/gl.h>
#import <OpenGL/glext.h>
#import <OpenGL/glu.h>
#import <sys/time.h>
#import "Source/Gl_saver.h"
#import "Source/Texture.h"

__private_extern__ double CurrentTime(void) {
    static double falso = 0; static int modo = -1;
    if (modo < 0) modo = getenv("FLURRY_CAPTURA") != NULL;
    if (modo) return falso += 1.0 / 60 / 2; // dos lecturas por cuadro
    struct timeval t; gettimeofday(&t, NULL);
    return t.tv_sec + t.tv_usec / 1000000.0;
}

// "Classic Flurry": los valores de fábrica del original.
static global_info_t *clasico(void) {
    global_info_t *f = calloc(1, sizeof *f);
    f->flurryRandomSeed = RandFlt(0.0, 300.0);
    f->numStreams = 5; f->streamExpansion = 100; f->currentColorMode = tiedyeColorMode;
    for (int i = 0; i < MAXNUMPARTICLES; i++) f->p[i] = calloc(1, sizeof(Particle));
    f->s = calloc(1, sizeof(SmokeV)); InitSmoke(f->s);
    f->star = calloc(1, sizeof(Star)); InitStar(f->star); f->star->rotSpeed = 1.0;
    for (int i = 0; i < 64; i++) { f->spark[i] = calloc(1, sizeof(Spark)); InitSpark(f->spark[i]); }
    return f;
}

// El original pinta siempre sobre lo ya pintado: acá ese lienzo es una textura.
@interface Lienzo : NSObject { @public global_info_t *f; NSOpenGLContext *gl; GLuint fbo, tex; int w, h; double antes; BOOL primero; } @end
@implementation Lienzo
- (id)initConContexto:(NSOpenGLContext *)c ancho:(int)ww alto:(int)hh {
    if ((self = [super init])) {
        gl = c; w = ww; h = hh; primero = YES;
        [gl makeCurrentContext];
        glGenTextures(1, &tex); glBindTexture(GL_TEXTURE_2D, tex);
        glTexParameteri(GL_TEXTURE_2D, GL_TEXTURE_MIN_FILTER, GL_LINEAR);
        glTexParameteri(GL_TEXTURE_2D, GL_TEXTURE_MAG_FILTER, GL_LINEAR);
        glTexImage2D(GL_TEXTURE_2D, 0, GL_RGBA16F_ARB, w, h, 0, GL_RGBA, GL_FLOAT, NULL);
        glGenFramebuffersEXT(1, &fbo); glBindFramebufferEXT(GL_FRAMEBUFFER_EXT, fbo);
        glFramebufferTexture2DEXT(GL_FRAMEBUFFER_EXT, GL_COLOR_ATTACHMENT0_EXT, GL_TEXTURE_2D, tex, 0);
        MakeTexture();
        f = clasico(); info = f; GLResize(w, h); GLSetupRC();
        antes = TimeInSecondsSinceStart();
    }
    return self;
}
- (void)cuadro {
    [gl makeCurrentContext];
    glBindFramebufferEXT(GL_FRAMEBUFFER_EXT, fbo); glViewport(0, 0, w, h);
    double ahora = TimeInSecondsSinceStart(), alfa = 5.0 * (ahora - antes);
    if (alfa > 0.2) alfa = 0.2;
    if (primero) { alfa = 1; primero = NO; }
    antes = ahora;
    glDisable(GL_TEXTURE_2D);
    glBlendFunc(GL_SRC_ALPHA, GL_ONE_MINUS_SRC_ALPHA);
    glColor4f(0, 0, 0, alfa); glRectd(0, 0, w, h);
    glBindTexture(GL_TEXTURE_2D, theTexture);
    info = f; GLResize(w, h); GLRenderScene();
}
- (void)mostrar {
    glBindFramebufferEXT(GL_READ_FRAMEBUFFER_EXT, fbo); glBindFramebufferEXT(GL_DRAW_FRAMEBUFFER_EXT, 0);
    glBlitFramebufferEXT(0, 0, w, h, 0, 0, w, h, GL_COLOR_BUFFER_BIT, GL_NEAREST);
    [gl flushBuffer];
}
@end

static NSOpenGLContext *contexto(void) {
    NSOpenGLPixelFormatAttribute a[] = { NSOpenGLPFAAccelerated, NSOpenGLPFADoubleBuffer, NSOpenGLPFAColorSize, 24, 0 };
    return [[NSOpenGLContext alloc] initWithFormat:[[NSOpenGLPixelFormat alloc] initWithAttributes:a] shareContext:nil];
}

@interface Ventana : NSWindow @end
@implementation Ventana
- (BOOL)canBecomeKeyWindow { return YES; }
@end

@interface App : NSObject <NSApplicationDelegate> { NSMutableArray *lienzos, *ventanas; NSPoint desde; double nacio; } @end
@implementation App
- (void)applicationDidFinishLaunching:(NSNotification *)n {
    lienzos = [NSMutableArray new]; ventanas = [NSMutableArray new];
    for (NSScreen *s in NSScreen.screens) {
        Ventana *v = [[Ventana alloc] initWithContentRect:s.frame styleMask:NSWindowStyleMaskBorderless backing:NSBackingStoreBuffered defer:NO];
        v.level = NSScreenSaverWindowLevel; v.backgroundColor = NSColor.blackColor; v.releasedWhenClosed = NO;
        v.collectionBehavior = NSWindowCollectionBehaviorCanJoinAllSpaces | NSWindowCollectionBehaviorFullScreenAuxiliary;
        NSView *vista = [[NSView alloc] initWithFrame:(NSRect){NSZeroPoint, s.frame.size}];
        vista.wantsBestResolutionOpenGLSurface = YES;
        v.contentView = vista; [v makeKeyAndOrderFront:nil]; [ventanas addObject:v];
        NSSize px = [vista convertSizeToBacking:vista.bounds.size];
        NSOpenGLContext *c = contexto(); c.view = vista;
        GLint uno = 1; [c setValues:&uno forParameter:NSOpenGLContextParameterSwapInterval];
        [lienzos addObject:[[Lienzo alloc] initConContexto:c ancho:px.width alto:px.height]];
    }
    [NSApp activateIgnoringOtherApps:YES]; [NSCursor hide];
    desde = NSEvent.mouseLocation; nacio = CurrentTime();
    [NSEvent addLocalMonitorForEventsMatchingMask:NSEventMaskKeyDown | NSEventMaskLeftMouseDown | NSEventMaskRightMouseDown | NSEventMaskScrollWheel handler:^NSEvent *(NSEvent *e) { [self fin]; return nil; }];
    NSTimer *t = [NSTimer timerWithTimeInterval:1.0 / 60 target:self selector:@selector(paso) userInfo:nil repeats:YES];
    [NSRunLoop.mainRunLoop addTimer:t forMode:NSRunLoopCommonModes];
}
- (void)paso {
    NSPoint p = NSEvent.mouseLocation;
    if (CurrentTime() - nacio < 0.8) desde = p;
    else if (fabs(p.x - desde.x) + fabs(p.y - desde.y) > 6) return [self fin];
    for (Lienzo *l in lienzos) { [l cuadro]; [l mostrar]; }
}
- (void)fin { [NSCursor unhide]; [NSApp hide:nil]; [NSApp terminate:nil]; }
@end

static int captura(const char *archivo, double segundos) {
    int w = 1440, h = 900;
    Lienzo *l = [[Lienzo alloc] initConContexto:contexto() ancho:w alto:h];
    for (int i = 0; i < segundos * 60; i++) [l cuadro];
    NSBitmapImageRep *b = [[NSBitmapImageRep alloc] initWithBitmapDataPlanes:NULL pixelsWide:w pixelsHigh:h bitsPerSample:8 samplesPerPixel:3 hasAlpha:NO isPlanar:NO colorSpaceName:NSDeviceRGBColorSpace bytesPerRow:w * 3 bitsPerPixel:24];
    glPixelStorei(GL_PACK_ALIGNMENT, 1); glReadPixels(0, 0, w, h, GL_RGB, GL_UNSIGNED_BYTE, b.bitmapData);
    printf("error gl: %u\n", glGetError());
    return ![[b representationUsingType:NSBitmapImageFileTypePNG properties:@{}] writeToFile:@(archivo) atomically:YES];
}

int main(int n, char **a) {
    @autoreleasepool {
        BOOL cap = n == 4 && !strcmp(a[1], "--captura");
        if (cap) setenv("FLURRY_CAPTURA", "1", 1);
        srand((unsigned)time(NULL)); OTSetup();
        if (cap) return captura(a[2], atof(a[3]));
        [NSApplication sharedApplication]; NSApp.activationPolicy = NSApplicationActivationPolicyAccessory;
        App *d = [App new]; NSApp.delegate = d; [NSApp run];
    }
    return 0;
}
