import java.util.Properties

plugins {
    id("com.android.application")
    // The Flutter Gradle Plugin must be applied after the Android and Kotlin Gradle plugins.
    id("dev.flutter.flutter-gradle-plugin")
}

val releaseProperties = Properties().apply {
    val file = rootProject.file(providers.environmentVariable("CAFE_POS_ANDROID_KEY_PROPERTIES").orElse("key.properties").get())
    if (file.isFile) file.inputStream().use(::load)
}
fun signingValue(name: String, variable: String): String? =
    providers.environmentVariable(variable).orNull ?: releaseProperties.getProperty(name)

val releaseStoreFile = signingValue("storeFile", "CAFE_POS_ANDROID_STORE_FILE")?.let(rootProject::file)
val releaseStorePassword = signingValue("storePassword", "CAFE_POS_ANDROID_STORE_PASSWORD")
val releaseAlias = signingValue("keyAlias", "CAFE_POS_ANDROID_KEY_ALIAS")
val releaseKeyPassword = signingValue("keyPassword", "CAFE_POS_ANDROID_KEY_PASSWORD")

android {
    namespace = "com.cafepos.cafepos_mobile"
    compileSdk = flutter.compileSdkVersion
    ndkVersion = flutter.ndkVersion

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    defaultConfig {
        applicationId = "com.cafepos.cafepos_mobile"
        minSdk = flutter.minSdkVersion
        targetSdk = flutter.targetSdkVersion
        manifestPlaceholders["cafePosDisplayName"] = "Cafe POS"
        versionCode = flutter.versionCode
        versionName = flutter.versionName
    }

    flavorDimensions += "environment"
    productFlavors {
        create("production") { dimension = "environment" }
        create("staging") {
            dimension = "environment"
            applicationIdSuffix = ".staging"
            manifestPlaceholders["cafePosDisplayName"] = "Cafe POS Staging"
        }
    }

    signingConfigs {
        create("release") {
            storeFile = releaseStoreFile
            storePassword = releaseStorePassword
            keyAlias = releaseAlias
            keyPassword = releaseKeyPassword
        }
    }

    buildTypes {
        release {
            signingConfig = signingConfigs.getByName("release")
            isMinifyEnabled = true
            isShrinkResources = true
            proguardFiles(
                getDefaultProguardFile("proguard-android-optimize.txt"),
                "proguard-rules.pro",
            )
        }
    }

}

kotlin {
    compilerOptions {
        jvmTarget = org.jetbrains.kotlin.gradle.dsl.JvmTarget.JVM_17
    }
}

flutter {
    source = "../.."
}


// Validate Flutter's actual build defines so direct Gradle/Flutter builds fail closed.
for (environment in listOf("production", "staging")) {
    val variant = environment.replaceFirstChar { it.uppercaseChar() } + "Release"
    val validate = tasks.register<Exec>("validate${variant}Inputs") {
        val local = Properties().apply {
            rootProject.file("local.properties").inputStream().use(::load)
        }
        val dart = rootProject.file("${local.getProperty("flutter.sdk")}/bin/dart")
        val validator = rootProject.file("../tool/validate_release_config.dart")
        commandLine(dart.path, validator.path, environment, providers.gradleProperty("dart-defines").orElse("").get())
        doFirst {
            check(releaseStoreFile?.isFile == true && !releaseStorePassword.isNullOrEmpty() &&
                  !releaseAlias.isNullOrEmpty() && !releaseKeyPassword.isNullOrEmpty() &&
                  !releaseAlias.equals("androiddebugkey", ignoreCase = true) &&
                  !releaseStoreFile?.name.equals("debug.keystore", ignoreCase = true)) {
                "Android release signing requires a non-debug keystore, alias and passwords supplied securely."
            }
        }
    }
    tasks.matching { it.name == "pre${variant}Build" }.configureEach { dependsOn(validate) }
}
