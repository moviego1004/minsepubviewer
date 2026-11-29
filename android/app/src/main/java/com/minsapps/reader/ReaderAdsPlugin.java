package com.minsapps.reader;

import android.app.Activity;
import android.content.Intent;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.text.TextUtils;
import android.util.DisplayMetrics;
import android.util.Log;
import android.util.TypedValue;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.webkit.WebView;
import android.widget.FrameLayout;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.TextView;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.google.android.gms.ads.AdListener;
import com.google.android.gms.ads.AdLoader;
import com.google.android.gms.ads.AdRequest;
import com.google.android.gms.ads.LoadAdError;
import com.google.android.gms.ads.MobileAds;
import com.google.android.gms.ads.RequestConfiguration;
import com.google.android.gms.ads.nativead.NativeAd;
import com.google.android.gms.ads.nativead.NativeAdOptions;
import com.google.android.gms.ads.nativead.NativeAdView;
import com.google.android.ump.ConsentInformation;
import com.google.android.ump.ConsentRequestParameters;
import com.google.android.ump.UserMessagingPlatform;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * AdMob native ad for the "이어 읽기" and "열린 문서" lists (plan 0-3, A안).
 *
 * The lists are HTML inside the WebView, so the ad is a real NativeAdView laid over an empty
 * slot that the page reserves at the bottom of the list window. The page sends the slot's
 * rectangle in CSS pixels; this plugin converts it to the WebView's position on screen.
 *
 * Rules kept here (not only in the page): G-rated ads only, no ads in a session that began
 * from another app's "open"/"share", no ad request until consent allows it, and release builds
 * without real AdMob IDs (android/admob.properties) never request ads.
 */
@CapacitorPlugin(name = "ReaderAds")
public class ReaderAdsPlugin extends Plugin {
    private static final String TAG = "ReaderAds";
    /** A displayed ad is replaced at most this often, so reopening a list does not spam requests. */
    private static final long RELOAD_INTERVAL_MS = 60_000L;
    /** Native ads should not be shown more than an hour after loading. */
    private static final long MAX_AD_AGE_MS = 55L * 60_000L;
    private static final long FAILED_RETRY_MS = 120_000L;
    private static final Pattern RGB = Pattern.compile("rgba?\\(\\s*(\\d+)[ ,]+(\\d+)[ ,]+(\\d+)");

    private boolean enabled;
    private boolean externalSession;
    private ConsentInformation consent;
    private final AtomicBoolean initStarted = new AtomicBoolean(false);
    private boolean initialized;
    private boolean loading;
    private long lastRequestAt;
    private long lastFailureAt;
    private NativeAd nativeAd;
    private long adLoadedAt;
    private boolean adShown;

    private FrameLayout container;
    private NativeAdView adView;
    private LinearLayout card;
    private ImageView icon;
    private TextView badge;
    private TextView headline;
    private TextView body;
    private TextView action;

    @Override
    public void load() {
        Activity activity = getActivity();
        enabled = getContext().getResources().getBoolean(R.bool.modu_ads_enabled);
        externalSession = isExternalIntent(activity.getIntent());
        if (!enabled) return;
        consent = UserMessagingPlatform.getConsentInformation(getContext());
        ConsentRequestParameters params = new ConsentRequestParameters.Builder().build();
        consent.requestConsentInfoUpdate(activity, params, () -> {
            // The consent form (EEA/UK etc.) is shown only when the user started the app
            // themselves, never on top of a document opened from another app.
            if (externalSession) {
                startAds();
                return;
            }
            UserMessagingPlatform.loadAndShowConsentFormIfRequired(activity, error -> {
                if (error != null) Log.w(TAG, "Consent form: " + error.getMessage());
                startAds();
                notifyState();
            });
        }, error -> {
            Log.w(TAG, "Consent info: " + error.getMessage());
            startAds();
        });
        // Consent given in an earlier session lets ads start without waiting for the update.
        startAds();
    }

    private static boolean isExternalIntent(Intent intent) {
        if (intent == null || intent.getAction() == null) return false;
        String action = intent.getAction();
        return Intent.ACTION_VIEW.equals(action) || Intent.ACTION_SEND.equals(action) || Intent.ACTION_SEND_MULTIPLE.equals(action);
    }

    @Override
    protected void handleOnNewIntent(Intent intent) {
        super.handleOnNewIntent(intent);
        if (!isExternalIntent(intent)) return;
        externalSession = true;
        removeView();
        notifyState();
    }

    private void startAds() {
        if (!enabled || consent == null || !consent.canRequestAds()) return;
        if (!initStarted.compareAndSet(false, true)) return;
        MobileAds.setRequestConfiguration(new RequestConfiguration.Builder()
            .setMaxAdContentRating(RequestConfiguration.MAX_AD_CONTENT_RATING_G)
            .build());
        new Thread(() -> MobileAds.initialize(getContext(), status -> getActivity().runOnUiThread(() -> {
            initialized = true;
            requestAd();
        })), "ReaderAdsInit").start();
    }

    private boolean isFresh(NativeAd ad) {
        return ad != null && System.currentTimeMillis() - adLoadedAt < MAX_AD_AGE_MS;
    }

    private boolean isAvailable() {
        return enabled && initialized && !externalSession && isFresh(nativeAd);
    }

    private void requestAd() {
        if (!initialized || loading || externalSession) return;
        long now = System.currentTimeMillis();
        if (isFresh(nativeAd) && !adShown) return;
        if (nativeAd != null && adShown && now - lastRequestAt < RELOAD_INTERVAL_MS && isFresh(nativeAd)) return;
        if (now - lastFailureAt < FAILED_RETRY_MS) return;
        loading = true;
        lastRequestAt = now;
        String unitId = getContext().getString(R.string.modu_native_ad_unit);
        AdLoader loader = new AdLoader.Builder(getContext(), unitId)
            .forNativeAd(ad -> {
                loading = false;
                Activity activity = getActivity();
                if (activity == null || activity.isDestroyed() || externalSession) {
                    ad.destroy();
                    return;
                }
                NativeAd old = nativeAd;
                nativeAd = ad;
                adLoadedAt = System.currentTimeMillis();
                adShown = false;
                if (container != null && container.getVisibility() == View.VISIBLE) {
                    bind(ad);
                    adShown = true;
                }
                if (old != null) old.destroy();
                notifyState();
            })
            .withAdListener(new AdListener() {
                @Override
                public void onAdFailedToLoad(LoadAdError error) {
                    loading = false;
                    lastFailureAt = System.currentTimeMillis();
                    Log.i(TAG, "No ad: " + error.getCode() + " " + error.getMessage());
                    notifyState();
                }
            })
            .withNativeAdOptions(new NativeAdOptions.Builder()
                .setAdChoicesPlacement(NativeAdOptions.ADCHOICES_TOP_RIGHT)
                .setRequestMultipleImages(false)
                .build())
            .build();
        loader.loadAd(new AdRequest.Builder().build());
    }

    private void notifyState() {
        JSObject state = new JSObject();
        state.put("available", isAvailable());
        notifyListeners("adStateChange", state);
    }

    private boolean privacyOptionsRequired() {
        return consent != null && consent.getPrivacyOptionsRequirementStatus() == ConsentInformation.PrivacyOptionsRequirementStatus.REQUIRED;
    }

    @PluginMethod
    public void status(PluginCall call) {
        getActivity().runOnUiThread(() -> {
            if (!isAvailable()) requestAd();
            JSObject result = new JSObject();
            result.put("available", isAvailable());
            result.put("privacyOptionsRequired", privacyOptionsRequired());
            call.resolve(result);
        });
    }

    /** Shows the ad over the page rectangle { x, y, width, height } given in CSS pixels. */
    @PluginMethod
    public void show(PluginCall call) {
        double x = call.getDouble("x", 0d);
        double y = call.getDouble("y", 0d);
        double width = call.getDouble("width", 0d);
        double height = call.getDouble("height", 0d);
        String label = call.getString("label", "Ad");
        JSObject colors = call.getObject("colors", new JSObject());
        getActivity().runOnUiThread(() -> {
            JSObject result = new JSObject();
            if (!isAvailable() || width <= 0 || height <= 0) {
                removeView();
                result.put("shown", false);
                call.resolve(result);
                return;
            }
            ensureView();
            style(colors, label);
            if (!adShown || adView.getTag() != nativeAd) bind(nativeAd);
            adShown = true;
            place(x, y, width, height);
            container.setVisibility(View.VISIBLE);
            result.put("shown", true);
            call.resolve(result);
        });
    }

    @PluginMethod
    public void hide(PluginCall call) {
        getActivity().runOnUiThread(() -> {
            boolean wasVisible = container != null && container.getVisibility() == View.VISIBLE;
            if (container != null) container.setVisibility(View.GONE);
            if (wasVisible) requestAd();
            call.resolve();
        });
    }

    @PluginMethod
    public void showPrivacyOptions(PluginCall call) {
        getActivity().runOnUiThread(() -> UserMessagingPlatform.showPrivacyOptionsForm(getActivity(), error -> {
            if (error != null) {
                call.reject(error.getMessage());
                return;
            }
            startAds();
            notifyState();
            call.resolve();
        }));
    }

    private int dp(float value) {
        return Math.round(TypedValue.applyDimension(TypedValue.COMPLEX_UNIT_DIP, value, getContext().getResources().getDisplayMetrics()));
    }

    private void place(double x, double y, double width, double height) {
        WebView webView = getBridge().getWebView();
        ViewGroup root = getActivity().findViewById(android.R.id.content);
        int[] web = new int[2];
        int[] rootAt = new int[2];
        webView.getLocationInWindow(web);
        root.getLocationInWindow(rootAt);
        // With width=device-width, one CSS pixel is one density-independent pixel.
        DisplayMetrics metrics = getContext().getResources().getDisplayMetrics();
        float scale = metrics.density;
        FrameLayout.LayoutParams params = (FrameLayout.LayoutParams) container.getLayoutParams();
        params.width = (int) Math.round(width * scale);
        params.height = (int) Math.round(height * scale);
        params.gravity = Gravity.TOP | Gravity.START;
        container.setLayoutParams(params);
        container.setX((float) (web[0] - rootAt[0] + x * scale));
        container.setY((float) (web[1] - rootAt[1] + y * scale));
    }

    private void ensureView() {
        if (container != null) return;
        android.content.Context context = getContext();
        container = new FrameLayout(context);
        container.setVisibility(View.GONE);
        adView = new NativeAdView(context);
        card = new LinearLayout(context);
        card.setOrientation(LinearLayout.HORIZONTAL);
        card.setGravity(Gravity.CENTER_VERTICAL);
        card.setPadding(dp(12), dp(10), dp(12), dp(10));

        icon = new ImageView(context);
        icon.setScaleType(ImageView.ScaleType.CENTER_CROP);
        LinearLayout.LayoutParams iconParams = new LinearLayout.LayoutParams(dp(44), dp(44));
        iconParams.setMarginEnd(dp(12));
        card.addView(icon, iconParams);

        LinearLayout texts = new LinearLayout(context);
        texts.setOrientation(LinearLayout.VERTICAL);
        LinearLayout titleRow = new LinearLayout(context);
        titleRow.setOrientation(LinearLayout.HORIZONTAL);
        titleRow.setGravity(Gravity.CENTER_VERTICAL);
        badge = new TextView(context);
        badge.setTextSize(TypedValue.COMPLEX_UNIT_SP, 11);
        badge.setTypeface(Typeface.DEFAULT_BOLD);
        badge.setPadding(dp(5), dp(1), dp(5), dp(1));
        LinearLayout.LayoutParams badgeParams = new LinearLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        badgeParams.setMarginEnd(dp(6));
        titleRow.addView(badge, badgeParams);
        headline = new TextView(context);
        headline.setTextSize(TypedValue.COMPLEX_UNIT_SP, 15);
        headline.setTypeface(Typeface.DEFAULT_BOLD);
        headline.setMaxLines(1);
        headline.setEllipsize(TextUtils.TruncateAt.END);
        titleRow.addView(headline, new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f));
        texts.addView(titleRow);
        body = new TextView(context);
        body.setTextSize(TypedValue.COMPLEX_UNIT_SP, 12);
        body.setMaxLines(2);
        body.setEllipsize(TextUtils.TruncateAt.END);
        LinearLayout.LayoutParams bodyParams = new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        bodyParams.topMargin = dp(2);
        texts.addView(body, bodyParams);
        card.addView(texts, new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f));

        action = new TextView(context);
        action.setTextSize(TypedValue.COMPLEX_UNIT_SP, 13);
        action.setTypeface(Typeface.DEFAULT_BOLD);
        action.setGravity(Gravity.CENTER);
        action.setMaxLines(1);
        action.setPadding(dp(12), dp(8), dp(12), dp(8));
        LinearLayout.LayoutParams actionParams = new LinearLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        actionParams.setMarginStart(dp(10));
        actionParams.topMargin = dp(8);
        card.addView(action, actionParams);

        adView.addView(card, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        adView.setIconView(icon);
        adView.setHeadlineView(headline);
        adView.setBodyView(body);
        adView.setCallToActionView(action);
        container.addView(adView, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        ViewGroup root = getActivity().findViewById(android.R.id.content);
        root.addView(container, new FrameLayout.LayoutParams(1, 1));
    }

    private static int color(JSObject colors, String key, int fallback) {
        String value = colors.getString(key);
        if (value == null) return fallback;
        Matcher match = RGB.matcher(value);
        if (match.find()) {
            return Color.rgb(Integer.parseInt(match.group(1)), Integer.parseInt(match.group(2)), Integer.parseInt(match.group(3)));
        }
        try { return Color.parseColor(value.trim()); } catch (IllegalArgumentException error) { return fallback; }
    }

    private void style(JSObject colors, String label) {
        int background = color(colors, "background", Color.WHITE);
        int text = color(colors, "text", Color.rgb(32, 35, 39));
        int muted = color(colors, "muted", Color.rgb(102, 106, 112));
        int accent = color(colors, "accent", Color.rgb(29, 78, 216));
        int line = color(colors, "line", Color.rgb(221, 223, 226));
        GradientDrawable cardBackground = new GradientDrawable();
        cardBackground.setColor(background);
        cardBackground.setCornerRadius(dp(12));
        cardBackground.setStroke(dp(1), line);
        card.setBackground(cardBackground);
        GradientDrawable badgeBackground = new GradientDrawable();
        badgeBackground.setColor(accent);
        badgeBackground.setCornerRadius(dp(4));
        badge.setBackground(badgeBackground);
        badge.setTextColor(Color.WHITE);
        badge.setText(label);
        headline.setTextColor(text);
        body.setTextColor(muted);
        GradientDrawable actionBackground = new GradientDrawable();
        actionBackground.setColor(accent);
        actionBackground.setCornerRadius(dp(8));
        action.setBackground(actionBackground);
        action.setTextColor(Color.WHITE);
    }

    private void bind(NativeAd ad) {
        if (adView == null || ad == null) return;
        headline.setText(ad.getHeadline());
        String bodyText = ad.getBody();
        body.setText(bodyText == null ? "" : bodyText);
        body.setVisibility(bodyText == null ? View.GONE : View.VISIBLE);
        if (ad.getIcon() != null && ad.getIcon().getDrawable() != null) {
            icon.setImageDrawable(ad.getIcon().getDrawable());
            icon.setVisibility(View.VISIBLE);
        } else {
            icon.setVisibility(View.GONE);
        }
        String cta = ad.getCallToAction();
        action.setText(cta == null ? "" : cta);
        action.setVisibility(cta == null ? View.GONE : View.VISIBLE);
        adView.setNativeAd(ad);
        adView.setTag(ad);
    }

    private void removeView() {
        if (container != null) container.setVisibility(View.GONE);
    }

    @Override
    protected void handleOnDestroy() {
        if (adView != null) adView.destroy();
        if (container != null && container.getParent() instanceof ViewGroup) ((ViewGroup) container.getParent()).removeView(container);
        container = null;
        adView = null;
        if (nativeAd != null) nativeAd.destroy();
        nativeAd = null;
        super.handleOnDestroy();
    }
}
